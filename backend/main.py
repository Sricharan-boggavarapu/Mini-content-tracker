from datetime import datetime, timedelta, timezone
from enum import Enum
from pathlib import Path
import re
from typing import Annotated
from uuid import uuid4

import httpx
from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Boolean, Column, DateTime, Integer, String, create_engine, or_, select, text
from sqlalchemy.orm import Session, declarative_base, sessionmaker

BASE_DIR = Path(__file__).resolve().parent
DATABASE_URL = f"sqlite:///{BASE_DIR / 'content_tracker.db'}"
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()


class Article(Base):
    __tablename__ = "articles"

    id = Column(Integer, primary_key=True, autoincrement=True)
    object_id = Column(String, unique=True, index=True, nullable=False)
    title = Column(String)
    url = Column(String)
    author = Column(String)
    points = Column(Integer)
    num_comments = Column(Integer)
    created_at = Column(String)
    fetched_keyword = Column(String, index=True)
    fetched_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    is_starred = Column(Boolean, default=False)


class Image(Base):
    __tablename__ = "images"

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String, nullable=False)
    source = Column(String)
    tags = Column(String)
    file_path = Column(String, nullable=False)
    uploaded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class SearchSort(str, Enum):
    latest = "latest"
    relevance = "relevance"
    points = "points"
    comments = "comments"


class DateRange(str, Enum):
    all = "all"
    day = "day"
    week = "week"
    month = "month"
    year = "year"


class SearchRequest(BaseModel):
    keyword: str = Field(..., min_length=1, max_length=80)
    sort_by: SearchSort = SearchSort.latest
    date_range: DateRange = DateRange.all


class StarArticleRequest(BaseModel):
    object_id: str = Field(..., min_length=1)
    title: str | None = None
    url: str | None = None
    author: str | None = None
    points: int = 0
    num_comments: int = 0
    created_at: str | None = None
    fetched_keyword: str = "starred"


class ArticleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int | None = None
    object_id: str
    title: str | None = None
    url: str | None = None
    author: str | None = None
    points: int = 0
    num_comments: int = 0
    created_at: str | None = None
    fetched_keyword: str
    fetched_at: datetime | None = None
    is_starred: bool = False


class ImageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    source: str | None = None
    tags: str | None = None
    file_path: str
    uploaded_at: datetime


class UploadResponse(BaseModel):
    message: str
    image: ImageResponse


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


app = FastAPI(title="Mini Content Tracker API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


@app.on_event("startup")
def startup() -> None:
    Base.metadata.create_all(bind=engine)
    ensure_article_columns()
    UPLOAD_DIR.mkdir(exist_ok=True)


def ensure_article_columns() -> None:
    with engine.begin() as connection:
        columns = {
            row[1]
            for row in connection.execute(text("PRAGMA table_info(articles)")).fetchall()
        }
        if "is_starred" not in columns:
            connection.execute(text("ALTER TABLE articles ADD COLUMN is_starred BOOLEAN DEFAULT 0"))


def clean_article(hit: dict, keyword: str) -> dict:
    title = hit.get("title") or hit.get("story_title") or "Untitled article"
    url = hit.get("url") or hit.get("story_url") or f"https://news.ycombinator.com/item?id={hit.get('objectID')}"
    return {
        "object_id": str(hit.get("objectID")),
        "title": title,
        "url": url,
        "author": hit.get("author") or "Unknown",
        "points": hit.get("points") or 0,
        "num_comments": hit.get("num_comments") or 0,
        "created_at": hit.get("created_at") or "",
        "fetched_keyword": keyword,
    }


def query_tokens(keyword: str) -> list[str]:
    return [token for token in re.findall(r"[a-z0-9]+", keyword.lower()) if len(token) > 1]


def searchable_text(hit: dict) -> str:
    values = [
        hit.get("title"),
        hit.get("story_title"),
        hit.get("url"),
        hit.get("story_url"),
        hit.get("story_text"),
    ]
    return " ".join(str(value or "").lower() for value in values)


def headline_text(hit: dict) -> str:
    values = [
        hit.get("title"),
        hit.get("story_title"),
    ]
    return " ".join(str(value or "").lower() for value in values)


def filter_relevant_hits(hits: list[dict], keyword: str) -> list[dict]:
    tokens = query_tokens(keyword)
    if len(tokens) < 2:
        return hits

    strict_matches = [hit for hit in hits if all(token in headline_text(hit) for token in tokens)]
    if strict_matches:
        return strict_matches

    minimum_matches = max(2, len(tokens) - 1)
    headline_matches = [
        hit
        for hit in hits
        if sum(1 for token in tokens if token in headline_text(hit)) >= minimum_matches
    ]
    if headline_matches:
        return headline_matches

    return [
        hit
        for hit in hits
        if sum(1 for token in tokens if token in searchable_text(hit)) >= minimum_matches
    ]


def hit_timestamp(hit: dict) -> int:
    return int(hit.get("created_at_i") or 0)


@app.post("/api/search", response_model=list[ArticleResponse])
async def search_articles(payload: SearchRequest):
    keyword = payload.keyword.strip()
    if not keyword:
        raise HTTPException(status_code=422, detail="Keyword cannot be empty.")

    tokens = query_tokens(keyword)
    endpoint = "search" if payload.sort_by == SearchSort.relevance or len(tokens) > 1 else "search_by_date"
    params: dict[str, str | int | list[str]] = {"query": keyword, "tags": "story", "hitsPerPage": 100}
    if payload.date_range != DateRange.all:
        ranges = {
            DateRange.day: timedelta(days=1),
            DateRange.week: timedelta(days=7),
            DateRange.month: timedelta(days=30),
            DateRange.year: timedelta(days=365),
        }
        since = datetime.now(timezone.utc) - ranges[payload.date_range]
        params["numericFilters"] = f"created_at_i>{int(since.timestamp())}"

    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            response = await client.get(f"https://hn.algolia.com/api/v1/{endpoint}", params=params)
            response.raise_for_status()
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Unable to fetch Hacker News results.") from exc

    hits = [hit for hit in response.json().get("hits", []) if hit.get("objectID")]
    hits = filter_relevant_hits(hits, keyword)
    if payload.sort_by == SearchSort.latest:
        hits = sorted(hits, key=hit_timestamp, reverse=True)
    elif payload.sort_by == SearchSort.points:
        hits = sorted(hits, key=lambda hit: hit.get("points") or 0, reverse=True)
    elif payload.sort_by == SearchSort.comments:
        hits = sorted(hits, key=lambda hit: hit.get("num_comments") or 0, reverse=True)

    articles = [clean_article(hit, keyword) for hit in hits]
    return articles


@app.post("/api/articles/star", response_model=ArticleResponse)
def star_article(payload: StarArticleRequest, db: Annotated[Session, Depends(get_db)]):
    article_data = payload.model_dump()
    article = db.scalar(select(Article).where(Article.object_id == payload.object_id))
    if article is None:
        article = Article(**article_data, is_starred=True)
        db.add(article)
    else:
        for field, value in article_data.items():
            if value is not None:
                setattr(article, field, value)
        article.is_starred = True
    db.commit()
    db.refresh(article)
    return article


@app.get("/api/articles", response_model=list[ArticleResponse])
def get_articles(
    db: Annotated[Session, Depends(get_db)],
    search: Annotated[str | None, Query(max_length=120)] = None,
):
    query = select(Article).order_by(Article.fetched_at.desc())
    if search:
        term = f"%{search.strip()}%"
        query = (
            select(Article)
            .where(
                or_(
                    Article.title.ilike(term),
                    Article.author.ilike(term),
                    Article.fetched_keyword.ilike(term),
                )
            )
            .order_by(Article.fetched_at.desc())
        )
    return db.scalars(query).all()


@app.get("/api/starred", response_model=list[ArticleResponse])
def get_starred_articles(db: Annotated[Session, Depends(get_db)]):
    return db.scalars(
        select(Article).where(Article.is_starred.is_(True)).order_by(Article.fetched_at.desc())
    ).all()


@app.post("/api/images", response_model=UploadResponse)
async def upload_image(
    db: Annotated[Session, Depends(get_db)],
    file: Annotated[UploadFile, File()],
    title: Annotated[str, Form(min_length=1, max_length=160)],
    source: Annotated[str, Form(max_length=240)] = "",
    tags: Annotated[str, Form(max_length=240)] = "",
):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload a valid image file.")

    extension = Path(file.filename or "").suffix.lower() or ".jpg"
    filename = f"{uuid4().hex}{extension}"
    destination = UPLOAD_DIR / filename

    contents = await file.read()
    if len(contents) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image must be smaller than 8MB.")
    destination.write_bytes(contents)

    image = Image(
        title=title.strip(),
        source=source.strip(),
        tags=tags.strip(),
        file_path=f"/uploads/{filename}",
    )
    db.add(image)
    db.commit()
    db.refresh(image)
    return {"message": "Image uploaded successfully.", "image": image}


@app.get("/api/images", response_model=list[ImageResponse])
def get_images(db: Annotated[Session, Depends(get_db)]):
    return db.scalars(select(Image).order_by(Image.uploaded_at.desc())).all()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
