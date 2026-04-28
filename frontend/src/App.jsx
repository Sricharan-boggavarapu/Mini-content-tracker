import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, Filter, ImagePlus, RefreshCw, SlidersHorizontal, UploadCloud } from "lucide-react";
import { getArticles, getImages, getStarredArticles, searchArticles, starArticle, uploadImage } from "./api";
import ArticleCard from "./components/ArticleCard";
import EmptyState from "./components/EmptyState";
import ImageCard from "./components/ImageCard";
import SearchInput from "./components/SearchInput";
import SkeletonCard from "./components/SkeletonCard";
import TabNavigation from "./components/TabNavigation";
import Toast from "./components/Toast";
import { matchesDateRange, sortArticles } from "./utils";

const emptyForm = {
  title: "",
  source: "",
  tags: "",
};

const sortOptions = [
  { value: "latest", label: "Latest first" },
  { value: "relevance", label: "Most relevant" },
  { value: "points", label: "Most points" },
  { value: "comments", label: "Most comments" },
];

const storedSortOptions = sortOptions.filter((option) => option.value !== "relevance");

const dateOptions = [
  { value: "all", label: "Any time" },
  { value: "day", label: "Past day" },
  { value: "week", label: "Past week" },
  { value: "month", label: "Past month" },
  { value: "year", label: "Past year" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("search");
  const [keyword, setKeyword] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [articles, setArticles] = useState([]);
  const [starredArticles, setStarredArticles] = useState([]);
  const [images, setImages] = useState([]);
  const [articleFilter, setArticleFilter] = useState("");
  const [starredFilter, setStarredFilter] = useState("");
  const [searchSort, setSearchSort] = useState("latest");
  const [searchDateRange, setSearchDateRange] = useState("all");
  const [articleSort, setArticleSort] = useState("latest");
  const [articleDateRange, setArticleDateRange] = useState("all");
  const [starredSort, setStarredSort] = useState("latest");
  const [starredDateRange, setStarredDateRange] = useState("all");
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingArticles, setLoadingArticles] = useState(true);
  const [loadingImages, setLoadingImages] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadArticles();
    loadStarredArticles();
    loadImages();
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  async function loadArticles() {
    setLoadingArticles(true);
    try {
      setArticles(await getArticles());
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoadingArticles(false);
    }
  }

  async function loadImages() {
    setLoadingImages(true);
    try {
      setImages(await getImages());
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoadingImages(false);
    }
  }

  async function loadStarredArticles() {
    try {
      setStarredArticles(await getStarredArticles());
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  function showToast(message, type = "success") {
    setToast({ message, type });
  }

  async function handleKeywordSearch(event) {
    event.preventDefault();
    const nextKeyword = keyword.trim();
    if (!nextKeyword) {
      showToast("Enter a keyword to search Hacker News.", "error");
      return;
    }

    setLoadingSearch(true);
    try {
      const results = await searchArticles(nextKeyword, {
        sortBy: searchSort,
        dateRange: searchDateRange,
      });
      setSearchResults(results);
      showToast(`Found ${results.length} Hacker News results for "${nextKeyword}". Star the ones you want to save.`);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoadingSearch(false);
    }
  }

  function handleFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormError("Please choose an image file.");
      return;
    }
    setFormError("");
    setSelectedFile(file);
    if (!form.title) {
      setForm((current) => ({ ...current, title: file.name.replace(/\.[^/.]+$/, "") }));
    }
  }

  async function handleUpload(event) {
    event.preventDefault();
    if (!selectedFile) {
      setFormError("Choose an image before uploading.");
      return;
    }
    if (!form.title.trim()) {
      setFormError("Title is required.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("title", form.title.trim());
    formData.append("source", form.source.trim());
    formData.append("tags", form.tags.trim());

    setUploading(true);
    setFormError("");
    try {
      const result = await uploadImage(formData);
      setImages((current) => [result.image, ...current]);
      setSelectedFile(null);
      setForm(emptyForm);
      if (fileInputRef.current) fileInputRef.current.value = "";
      showToast("Image uploaded successfully.");
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setUploading(false);
    }
  }

  async function handleStarArticle(article) {
    try {
      const saved = await starArticle(article);
      setStarredArticles((current) => {
        const withoutDuplicate = current.filter((item) => item.object_id !== saved.object_id);
        return [saved, ...withoutDuplicate];
      });
      setArticles((current) => {
        const index = current.findIndex((item) => item.object_id === saved.object_id);
        if (index === -1) return [saved, ...current];
        return current.map((item) => (item.object_id === saved.object_id ? saved : item));
      });
      showToast("Saved to Starred.");
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  const filteredArticles = useMemo(() => {
    const term = articleFilter.trim().toLowerCase();
    const filtered = articles.filter(
      (article) =>
        matchesDateRange(article, articleDateRange) &&
        (!term ||
          [article.title, article.author, article.fetched_keyword].some((value) =>
            String(value || "").toLowerCase().includes(term),
          )),
    );
    return sortArticles(filtered, articleSort);
  }, [articleDateRange, articleFilter, articleSort, articles]);

  const filteredStarredArticles = useMemo(() => {
    const term = starredFilter.trim().toLowerCase();
    const filtered = starredArticles.filter(
      (article) =>
        matchesDateRange(article, starredDateRange) &&
        (!term ||
          [article.title, article.author, article.fetched_keyword].some((value) =>
            String(value || "").toLowerCase().includes(term),
          )),
    );
    return sortArticles(filtered, starredSort);
  }, [starredArticles, starredDateRange, starredFilter, starredSort]);

  const visibleSearchResults = useMemo(
    () => sortArticles(searchResults, searchSort),
    [searchResults, searchSort],
  );

  const starredIds = useMemo(
    () => new Set(starredArticles.map((article) => article.object_id)),
    [starredArticles],
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <Toast toast={toast} />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 md:flex-row md:items-end">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
                <SlidersHorizontal className="h-4 w-4" />
                Mini Content Tracker
              </p>
              <h1 className="mt-3 text-3xl font-bold text-slate-950 sm:text-4xl">
                Track fresh content with cleaner filters.
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Search Hacker News latest-first by default, then narrow saved articles by topic,
                date, popularity, or discussion volume.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
              <span className="font-semibold text-slate-950">{articles.length}</span> articles
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-semibold text-slate-950">{starredArticles.length}</span> starred
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-semibold text-slate-950">{images.length}</span> images
            </div>
          </div>
          <TabNavigation activeTab={activeTab} onChange={setActiveTab} />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="transition-all duration-200">
          {activeTab === "search" && (
            <section className="space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex flex-col gap-2">
                  <h2 className="text-2xl font-bold text-slate-950">Keyword Search</h2>
                  <p className="text-sm text-slate-600">
                    Pull fresh Hacker News stories into your local SQLite tracker.
                  </p>
                </div>
                <div className="space-y-4">
                  <SearchInput
                    value={keyword}
                    onChange={setKeyword}
                    onSubmit={handleKeywordSearch}
                    placeholder="Try rust, sqlite, fastapi..."
                    buttonLabel={loadingSearch ? "Searching..." : "Search HN"}
                    disabled={loadingSearch}
                  />
                  <FilterBar>
                    <SelectField
                      icon={SlidersHorizontal}
                      label="Sort by"
                      value={searchSort}
                      onChange={setSearchSort}
                      options={sortOptions}
                    />
                    <SelectField
                      icon={CalendarDays}
                      label="Date"
                      value={searchDateRange}
                      onChange={setSearchDateRange}
                      options={dateOptions}
                    />
                    <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">
                      Latest first is the default. Relevance uses Hacker News ranking.
                    </div>
                  </FilterBar>
                </div>
              </div>

              {loadingSearch ? (
                <CardGrid>
                  {[0, 1, 2, 3, 4, 5].map((item) => (
                    <SkeletonCard key={item} />
                  ))}
                </CardGrid>
              ) : visibleSearchResults.length > 0 ? (
                <CardGrid>
                  {visibleSearchResults.map((article) => (
                    <ArticleCard
                      key={article.object_id}
                      article={article}
                      isStarred={starredIds.has(article.object_id)}
                      onStar={handleStarArticle}
                    />
                  ))}
                </CardGrid>
              ) : (
                <EmptyState
                  type="search"
                  title="Start with a keyword"
                  description="Search Hacker News and the fetched articles will be saved locally for later filtering."
                />
              )}
            </section>
          )}

          {activeTab === "articles" && (
            <section className="space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-950">Stored Articles</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      {filteredArticles.length} of {articles.length} saved articles shown
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={loadArticles}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:bg-slate-100 hover:shadow-lg"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Refresh
                  </button>
                </div>
                <div className="grid gap-4 lg:grid-cols-[1fr_220px_220px]">
                  <SearchInput
                    value={articleFilter}
                    onChange={setArticleFilter}
                    placeholder="Filter by title, author, or keyword"
                  />
                  <SelectField
                    icon={Filter}
                    label="Sort by"
                    value={articleSort}
                    onChange={setArticleSort}
                    options={storedSortOptions}
                  />
                  <SelectField
                    icon={CalendarDays}
                    label="Date"
                    value={articleDateRange}
                    onChange={setArticleDateRange}
                    options={dateOptions}
                  />
                </div>
              </div>

              {loadingArticles ? (
                <CardGrid>
                  {[0, 1, 2, 3, 4, 5].map((item) => (
                    <SkeletonCard key={item} />
                  ))}
                </CardGrid>
              ) : filteredArticles.length > 0 ? (
                <CardGrid>
                  {filteredArticles.map((article) => (
                    <ArticleCard key={article.object_id} article={article} />
                  ))}
                </CardGrid>
              ) : (
                <EmptyState
                  type="articles"
                  title={articles.length ? "No matches found" : "No articles stored yet"}
                  description={
                    articles.length
                      ? "Adjust the filter to bring more saved stories back into view."
                      : "Run a keyword search to save Hacker News articles into your local database."
                  }
                />
              )}
            </section>
          )}

          {activeTab === "starred" && (
            <section className="space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-950">Starred Articles</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      {filteredStarredArticles.length} of {starredArticles.length} starred articles shown
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={loadStarredArticles}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:bg-slate-100 hover:shadow-lg"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Refresh
                  </button>
                </div>
                <div className="grid gap-4 lg:grid-cols-[1fr_220px_220px]">
                  <SearchInput
                    value={starredFilter}
                    onChange={setStarredFilter}
                    placeholder="Filter starred articles"
                  />
                  <SelectField
                    icon={Filter}
                    label="Sort by"
                    value={starredSort}
                    onChange={setStarredSort}
                    options={storedSortOptions}
                  />
                  <SelectField
                    icon={CalendarDays}
                    label="Date"
                    value={starredDateRange}
                    onChange={setStarredDateRange}
                    options={dateOptions}
                  />
                </div>
              </div>

              {filteredStarredArticles.length > 0 ? (
                <CardGrid>
                  {filteredStarredArticles.map((article) => (
                    <ArticleCard key={article.object_id} article={article} isStarred />
                  ))}
                </CardGrid>
              ) : (
                <EmptyState
                  type="articles"
                  title={starredArticles.length ? "No starred matches found" : "No starred articles yet"}
                  description={
                    starredArticles.length
                      ? "Adjust the filter or date range to show more saved stories."
                      : "Search Hacker News, then click the star on a result card to save it here."
                  }
                />
              )}
            </section>
          )}

          {activeTab === "images" && (
            <section className="space-y-8">
              <form
                onSubmit={handleUpload}
                className="grid gap-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-[1.1fr_0.9fr]"
              >
                <div
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    handleFile(event.dataTransfer.files?.[0]);
                  }}
                  className="flex min-h-80 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition-all duration-200 hover:border-blue-400 hover:bg-blue-50"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {previewUrl ? (
                    <img src={previewUrl} alt="Selected preview" className="max-h-72 rounded-lg object-contain shadow-soft" />
                  ) : (
                    <>
                      <div className="rounded-2xl bg-white p-5 text-blue-600 shadow-sm">
                        <UploadCloud className="h-10 w-10" />
                      </div>
                      <h2 className="mt-5 text-xl font-bold text-slate-950">Drop an image here</h2>
                      <p className="mt-2 max-w-sm text-sm text-slate-600">
                        Click to browse or drag a file into this upload zone.
                      </p>
                    </>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) => handleFile(event.target.files?.[0])}
                  />
                </div>

                <div className="flex flex-col justify-center gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-950">Image Upload</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Attach source context and comma-separated tags for your visual references.
                    </p>
                  </div>
                  <Field
                    label="Title"
                    value={form.title}
                    onChange={(value) => setForm((current) => ({ ...current, title: value }))}
                    placeholder="Architecture diagram"
                  />
                  <Field
                    label="Source"
                    value={form.source}
                    onChange={(value) => setForm((current) => ({ ...current, source: value }))}
                    placeholder="Blog, docs, screenshot, or URL"
                  />
                  <Field
                    label="Tags"
                    value={form.tags}
                    onChange={(value) => setForm((current) => ({ ...current, tags: value }))}
                    placeholder="research, backend, diagram"
                  />
                  {formError && <p className="text-sm font-semibold text-red-600">{formError}</p>}
                  <button
                    type="submit"
                    disabled={uploading}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 font-semibold text-white shadow-sm transition-all duration-200 hover:scale-105 hover:bg-blue-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
                  >
                    {uploading ? (
                      <>
                        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        Uploading
                      </>
                    ) : (
                      <>
                        <ImagePlus className="h-5 w-5" />
                        Upload Image
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-950">Image Gallery</h2>
                  <p className="mt-1 text-sm text-slate-600">{images.length} uploaded images</p>
                </div>
                <button
                  type="button"
                  onClick={loadImages}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:bg-slate-100 hover:shadow-lg"
                >
                  <RefreshCw className="h-4 w-4" />
                  Refresh
                </button>
              </div>

              {loadingImages ? (
                <CardGrid>
                  {[0, 1, 2].map((item) => (
                    <SkeletonCard key={item} />
                  ))}
                </CardGrid>
              ) : images.length > 0 ? (
                <CardGrid>
                  {images.map((image) => (
                    <ImageCard key={image.id} image={image} />
                  ))}
                </CardGrid>
              ) : (
                <EmptyState
                  type="images"
                  title="No images uploaded yet"
                  description="Upload your first image with a title, source, and useful tags."
                />
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

function CardGrid({ children }) {
  return <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

function Field({ label, value, onChange, placeholder }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-slate-900 shadow-sm outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
      />
    </label>
  );
}

function FilterBar({ children }) {
  return <div className="grid gap-3 lg:grid-cols-[220px_220px_1fr]">{children}</div>;
}

function SelectField({ icon: Icon, label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
        <Icon className="h-4 w-4 text-slate-400" />
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm outline-none transition-all duration-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
