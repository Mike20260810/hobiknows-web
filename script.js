/* ===========================
   Header Dropdown Menu
   =========================== */

function initDropdownMenus() {
  const dropdowns = document.querySelectorAll(".dropdown");

  if (!dropdowns.length) return;

  dropdowns.forEach((dropdown) => {
    const toggle = dropdown.querySelector(".dropdown-toggle");
    const menu = dropdown.querySelector(".dropdown-menu");

    if (!toggle || !menu) return;

    toggle.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();

      const isOpen = dropdown.classList.contains("open");

      dropdowns.forEach((item) => {
        item.classList.remove("open");
      });

      if (!isOpen) {
        dropdown.classList.add("open");
      }
    });

    menu.addEventListener("click", (event) => {
      event.stopPropagation();
    });
  });

  document.addEventListener("click", () => {
    dropdowns.forEach((dropdown) => {
      dropdown.classList.remove("open");
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      dropdowns.forEach((dropdown) => {
        dropdown.classList.remove("open");
      });
    }
  });
}


/* =========================================================
   Shared Front Matter & Markdown Parser
   ========================================================= */

function parseMarkdown(text) {
  const frontMatterRegex = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;
  const match = frontMatterRegex.exec(text);

  if (!match) return { meta: {}, body: text };

  const rawMeta = match[1];
  const body = match[2];
  const meta = {};
  let currentKey = null;

  rawMeta.split(/\r?\n/).forEach((line) => {
    const keyMatch = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (keyMatch) {
      currentKey = keyMatch[1].trim();
      let value = keyMatch[2].trim();
      if (value === ">" || value === "|") {
        meta[currentKey] = "";
      } else {
        meta[currentKey] = value.replace(/^["'](.*)["']$/, "$1");
      }
    } else if (currentKey && /^\s+/.test(line)) {
      const part = line.trim();
      meta[currentKey] = meta[currentKey]
        ? `${meta[currentKey]} ${part}`
        : part;
    }
  });

  return { meta, body };
}

/* =========================================================
   Decap CMS Markdown Fetcher for Highlight Page
   ========================================================= */

async function loadHighlightPosts() {
  const leadContainer = document.querySelector(".lead-story");
  const newsGridContainer = document.querySelector(".highlight-news-grid");

  if (!leadContainer || !newsGridContainer) return;

  try {
    const response = await fetch("https://api.github.com/repos/Mike20260810/hobiknows-web/contents/posts/highlight");
    
    if (!response.ok) {
      console.log("No dynamic CMS posts found or API limit reached.");
      return;
    }

    const files = await response.json();
    const mdFiles = files.filter(file => file.name.endsWith(".md"));

    if (mdFiles.length === 0) return;

    const posts = await Promise.all(
      mdFiles.map(async (file) => {
        const res = await fetch(file.download_url);
        const text = await res.text();
        const { meta, body } = parseMarkdown(text);
        return { ...meta, body, downloadUrl: file.download_url };
      })
    );

    posts.sort((a, b) => {
      const dateA = a.date ? new Date(a.date).getTime() : 0;
      const dateB = b.date ? new Date(b.date).getTime() : 0;
      return dateB - dateA;
    });

    const lead = posts[0];
    if (lead) {
      const formattedDate = lead.date ? new Date(lead.date).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }).toUpperCase() : "RECENT";
      const detailUrl = `article.html?path=${encodeURIComponent(lead.downloadUrl)}`;
      const leadImg = lead.image ? lead.image.replace(/^\//, "") : "https://images.unsplash.com/photo-1521295121783-8a321d551ad2?auto=format&fit=crop&w=1600&q=85";

      leadContainer.innerHTML = `
        <div class="lead-story-image" style="background-image: url('${leadImg}');">
          <div class="lead-story-badge">TOP STORY</div>
        </div>
        <div class="lead-story-content">
          <div class="story-meta">
            ${lead.category || 'GLOBAL'} <span>·</span> ${formattedDate}
          </div>
          <h3><a href="${detailUrl}" style="color: inherit; text-decoration: none;">${lead.title || 'Untitled'}</a></h3>
          <p>${lead.summary || (lead.body ? lead.body.slice(0, 150) + '...' : '')}</p>
          <a href="${detailUrl}" class="read-story">Read Full Story <span>→</span></a>
        </div>
      `;
    }

    if (posts.length > 1) {
      const otherPosts = posts.slice(1, 4);
      newsGridContainer.innerHTML = otherPosts.map(post => {
        const cardDetailUrl = `article.html?path=${encodeURIComponent(post.downloadUrl)}`;
        const postImg = post.image ? post.image.replace(/^\//, "") : "https://images.unsplash.com/photo-1494412651409-8963ce7935a7?auto=format&fit=crop&w=800&q=80";
        return `
          <article class="highlight-news-card">
            <a href="${cardDetailUrl}" class="highlight-news-image">
              <img src="${postImg}" alt="${post.title || 'News'}">
            </a>
            <div class="highlight-news-body">
              <div class="news-category">${post.category || 'NEWS'}</div>
              <h3><a href="${cardDetailUrl}" style="color: inherit; text-decoration: none;">${post.title || 'Untitled'}</a></h3>
              <p>${post.summary || (post.body ? post.body.slice(0, 100) + '...' : '')}</p>
              <div class="news-footer">
                <span>${post.date ? new Date(post.date).toLocaleDateString("en-US", { month: "short", day: "2-digit" }).toUpperCase() : 'RECENT'}</span>
                <a href="${cardDetailUrl}">→</a>
              </div>
            </div>
          </article>
        `;
      }).join('');
    }

  } catch (error) {
    console.error("Error loading CMS posts:", error);
  }
}


/* =========================================================
   Decap CMS Markdown Fetcher for Hobi's Stash Page
   ========================================================= */

async function loadStashItems() {
  const stashGrid = document.getElementById("stash-items-grid");
  if (!stashGrid) return;

  const CACHE_KEY = "hobiknows_stash_cache_v1";

  const renderCards = (items) => {
    stashGrid.innerHTML = items.map((item, idx) => {
      const num = String(idx + 1).padStart(2, "0");
      const imgSrc = item.image ? item.image.replace(/^\//, "") : "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=800&q=85";
      const shortsButton = item.shorts_url
        ? `<a href="${item.shorts_url}" target="_blank" rel="noopener noreferrer" class="stash-shorts-link">▶ Watch 15s Demo</a>`
        : "";

      return `
        <article class="stash-card">
          <div class="stash-media">
            <img src="${imgSrc}" alt="${item.title || 'Product'}">
            <span class="stash-badge">${num} · ${item.category || 'CURATED'}</span>
          </div>

          <div class="stash-body">
            <div class="stash-meta">
              <span>${item.category || 'PICK'}</span>
              <span>${item.tag || 'TOP PICK'}</span>
            </div>

            <h3>${item.title || 'Untitled Product'}</h3>
            <p>${item.summary || ''}</p>

            <div class="stash-actions">
              <a href="${item.amazon_url || 'https://www.amazon.com/'}" target="_blank" rel="nofollow noopener noreferrer" class="stash-amazon-btn">
                Check Price on Amazon <span>→</span>
              </a>
              ${shortsButton}
            </div>
          </div>
        </article>
      `;
    }).join("");
  };

  const cached = localStorage.getItem(CACHE_KEY);
  if (cached) {
    try {
      const parsedCache = JSON.parse(cached);
      if (Array.isArray(parsedCache) && parsedCache.length > 0) {
        renderCards(parsedCache);
      }
    } catch (e) {
      localStorage.removeItem(CACHE_KEY);
    }
  }

  try {
    const response = await fetch("https://api.github.com/repos/Mike20260810/hobiknows-web/contents/posts/stash");
    if (!response.ok) return;

    const files = await response.json();
    const mdFiles = files.filter(file => file.name.endsWith(".md"));
    if (mdFiles.length === 0) return;

    const items = await Promise.all(
      mdFiles.map(async (file) => {
        const res = await fetch(file.download_url);
        const text = await res.text();
        const { meta } = parseMarkdown(text);
        return meta;
      })
    );

    items.sort((a, b) => {
      const dateA = a.date ? new Date(a.date).getTime() : 0;
      const dateB = b.date ? new Date(b.date).getTime() : 0;
      return dateB - dateA;
    });

    const serialized = JSON.stringify(items);
    if (cached !== serialized) {
      localStorage.setItem(CACHE_KEY, serialized);
      renderCards(items);
    }
  } catch (error) {
    console.error("Error loading Stash items:", error);
  }
}


/* =========================================================
   Decap CMS Markdown Fetcher for Travel Page
   ========================================================= */

async function loadTravelPosts() {
  const travelGrid = document.getElementById("travel-items-grid");
  if (!travelGrid) return;

  const CACHE_KEY = "hobiknows_travel_cache_v1";

  const renderCards = (items) => {
    if (!items.length) {
      travelGrid.innerHTML = `<p style="color:#637085;">No travel guides published yet. Add your first journey in the CMS!</p>`;
      return;
    }

    travelGrid.innerHTML = items.map((item, idx) => {
      const num = String(idx + 1).padStart(2, "0");
      const imgSrc = item.image
        ? item.image.replace(/^\//, "")
        : "https://images.unsplash.com/photo-1538485399081-7191377e8241?auto=format&fit=crop&w=900&q=80";

      const isExternal = Boolean(item.external_url);
      const linkHref = isExternal
        ? item.external_url
        : `article.html?path=${encodeURIComponent(item.downloadUrl)}&back=travel`;
      const linkAttrs = isExternal ? `target="_blank" rel="nofollow noopener noreferrer"` : "";
      const linkText = isExternal ? "Explore Now" : "Read Guide";

      return `
        <article class="travel-card-item">
          <a href="${linkHref}" ${linkAttrs} class="travel-thumb" style="display:block;">
            <img src="${imgSrc}" alt="${item.title || 'Travel Guide'}">
            <span class="travel-badge">${num} · ${item.badge || 'GUIDE'}</span>
          </a>
          <div class="travel-body">
            <div class="travel-meta">
              <span>${item.category || 'CITY GUIDE'}</span>
              <span>${item.location || 'WORLDWIDE'}</span>
            </div>
            <h3>
              <a href="${linkHref}" ${linkAttrs} style="color:inherit; text-decoration:none;">
                ${item.title || 'Untitled Journey'}
              </a>
            </h3>
            <p>${item.summary || (item.body ? item.body.slice(0, 120) + '...' : '')}</p>
            <a href="${linkHref}" ${linkAttrs} class="travel-link">
              ${linkText} <span>→</span>
            </a>
          </div>
        </article>
      `;
    }).join("");
  };

  // 1. 캐시된 데이터가 있으면 즉시 렌더링
  const cached = localStorage.getItem(CACHE_KEY);
  if (cached) {
    try {
      const parsedCache = JSON.parse(cached);
      if (Array.isArray(parsedCache) && parsedCache.length > 0) {
        renderCards(parsedCache);
      }
    } catch (e) {
      localStorage.removeItem(CACHE_KEY);
    }
  }

  // 2. GitHub에서 최신 데이터 동기화
  try {
    const response = await fetch("https://api.github.com/repos/Mike20260810/hobiknows-web/contents/posts/travel");
    if (!response.ok) return;

    const files = await response.json();
    const mdFiles = files.filter(file => file.name.endsWith(".md"));

    const items = await Promise.all(
      mdFiles.map(async (file) => {
        const res = await fetch(file.download_url);
        const text = await res.text();
        const { meta, body } = parseMarkdown(text);
        return { ...meta, body, downloadUrl: file.download_url };
      })
    );

    items.sort((a, b) => {
      const dateA = a.date ? new Date(a.date).getTime() : 0;
      const dateB = b.date ? new Date(b.date).getTime() : 0;
      return dateB - dateA;
    });

    const serialized = JSON.stringify(items);
    if (cached !== serialized) {
      localStorage.setItem(CACHE_KEY, serialized);
      renderCards(items);
    }
  } catch (error) {
    console.error("Error loading Travel posts:", error);
  }
}


/* =========================================================
   Decap CMS Markdown Fetcher for TIKITA Page
   ========================================================= */

async function loadTikitaPosts() {
  const tikitaGrid = document.getElementById("tikita-items-grid");
  if (!tikitaGrid) return;

  const CACHE_KEY = "hobiknows_tikita_cache_v1";

  const renderCards = (items) => {
    if (!Array.isArray(items) || items.length === 0) return;

    tikitaGrid.innerHTML = items.map((item, idx) => {
      const num = String(idx + 1).padStart(2, "0");
      const imgSrc = item.image
        ? item.image.replace(/^\//, "")
        : "tikita-assets/ex-girlfriend-junior.png";
      const storyUrl = item.tikita_url || "https://tikita.ai/";
      const titleText = item.title || "Untitled Story";

      return `
        <article class="tikita-cover-card">
          <a class="tikita-cover-image"
             href="${storyUrl}"
             target="_blank"
             rel="noopener noreferrer"
             aria-label="${titleText}">
            <img src="${imgSrc}" alt="${titleText}">
            <span class="tikita-cover-number">${num}</span>
          </a>
          <div class="tikita-cover-info">
            <span>${item.category || "TIKITA · STORY"}</span>
            <h3>${titleText}</h3>
            <p>${item.summary || ""}</p>
          </div>
        </article>
      `;
    }).join("");
  };

  // 1. 캐시된 데이터가 있으면 즉시 렌더링
  const cached = localStorage.getItem(CACHE_KEY);
  if (cached) {
    try {
      const parsedCache = JSON.parse(cached);
      if (Array.isArray(parsedCache) && parsedCache.length > 0) {
        renderCards(parsedCache);
      }
    } catch (e) {
      localStorage.removeItem(CACHE_KEY);
    }
  }

  // 2. GitHub posts/tikita 폴더에서 최신 스토리 동기화
  try {
    const response = await fetch(
      "https://api.github.com/repos/Mike20260810/hobiknows-web/contents/posts/tikita"
    );
    if (!response.ok) return;

    const files = await response.json();
    const mdFiles = files.filter((file) => file.name.endsWith(".md"));
    if (mdFiles.length === 0) return;

    const items = await Promise.all(
      mdFiles.map(async (file) => {
        const res = await fetch(file.download_url);
        const text = await res.text();
        const { meta } = parseMarkdown(text);
        return meta;
      })
    );

    items.sort((a, b) => {
      const dateA = a.date ? new Date(a.date).getTime() : 0;
      const dateB = b.date ? new Date(b.date).getTime() : 0;
      return dateB - dateA;
    });

    const serialized = JSON.stringify(items);
    if (cached !== serialized) {
      localStorage.setItem(CACHE_KEY, serialized);
      renderCards(items);
    }
  } catch (error) {
    console.error("Error loading Tikita posts:", error);
  }
}


/* =========================================================
   Home Page: Sync Latest Insights Cards from Highlight CMS
   ========================================================= */

async function loadHomeLatestInsights() {
  const insightsGrid = document.getElementById("home-latest-insights-grid");
  if (!insightsGrid) return;

  const CACHE_KEY = "hobiknows_highlight_cache_v1";

  const formatShortDate = (dateStr) => {
    if (!dateStr) return "RECENT";
    const d = new Date(dateStr);
    return isNaN(d)
      ? "RECENT"
      : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const renderCards = (posts) => {
    if (!Array.isArray(posts) || posts.length === 0) return;

    const topThree = posts.slice(0, 3);
    insightsGrid.innerHTML = topThree
      .map((post) => {
        const imgSrc = post.image
          ? post.image.replace(/^\//, "")
          : "https://images.unsplash.com/photo-1494412651409-8963ce7935a7?auto=format&fit=crop&w=700&q=80";
        const detailUrl = post.downloadUrl
          ? `article.html?path=${encodeURIComponent(post.downloadUrl)}`
          : "highlight.html";

        return `
          <article class="article-card">
            <a href="${detailUrl}" style="text-decoration:none; color:inherit; display:block; height:100%;">
              <div class="article-thumb" style="background-image:url('${imgSrc}')"></div>
              <div class="article-body">
                <div class="article-meta">
                  <span class="badge blue-badge">${post.category || "INSIGHT"}</span>
                  <span>${formatShortDate(post.date)}</span>
                </div>
                <h4>${post.title || "Untitled"}</h4>
                <p>${post.summary || (post.body ? post.body.slice(0, 100) + "..." : "")}</p>
              </div>
            </a>
          </article>
        `;
      })
      .join("");
  };

  // 1. 캐시된 데이터가 있으면 즉시 렌더링
  const cached = localStorage.getItem(CACHE_KEY);
  if (cached) {
    try {
      renderCards(JSON.parse(cached));
    } catch (e) {
      localStorage.removeItem(CACHE_KEY);
    }
  }

  // 2. GitHub posts/highlight 폴더에서 최신 글 동기화
  try {
    const res = await fetch(
      "https://api.github.com/repos/Mike20260810/hobiknows-web/contents/posts/highlight"
    );
    if (!res.ok) return;

    const files = await res.json();
    const mdFiles = files.filter((f) => f.name.endsWith(".md"));
    if (mdFiles.length === 0) return;

    const posts = await Promise.all(
      mdFiles.map(async (file) => {
        const r = await fetch(file.download_url);
        const { meta, body } = parseMarkdown(await r.text());
        return { ...meta, body, downloadUrl: file.download_url };
      })
    );

    posts.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

    const serialized = JSON.stringify(posts);
    if (cached !== serialized) {
      localStorage.setItem(CACHE_KEY, serialized);
      renderCards(posts);
    }
  } catch (e) {
    console.error("Failed to sync home latest insights:", e);
  }
}


/* =========================================================
   Home Page: Sync Latest Travel & Stash Cards from CMS
   ========================================================= */

async function loadHomeLatestDiscoveries() {
  const tikitaCard = document.getElementById("latest-tikita-card");
  const travelCard = document.getElementById("latest-travel-card");
  const stashCard = document.getElementById("latest-stash-card");

  if (!tikitaCard && !travelCard && !stashCard) return;

  const formatShortDate = (dateStr) => {
    if (!dateStr) return "RECENT";
    const d = new Date(dateStr);
    return isNaN(d) ? "RECENT" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  // 0. Latest Tikita Card
  if (tikitaCard) {
    const updateTikitaCard = (latest) => {
      if (!latest) return;
      const imgSrc = latest.image
        ? latest.image.replace(/^\//, "")
        : "tikita-assets/ex-girlfriend-junior.png";
      const href = latest.tikita_url || "tikita.html";

      tikitaCard.innerHTML = `
        <a href="${href}" target="_blank" rel="noopener noreferrer" style="text-decoration:none; color:inherit;">
          <div class="article-thumb" style="background-image:url('${imgSrc}'); background-position:center 20%;"></div>
          <div class="article-body">
            <div class="article-meta">
              <span class="badge pink-badge">TIKITA</span>
              <span>${formatShortDate(latest.date)}</span>
            </div>
            <h4>${latest.title || "Untitled Story"}</h4>
            <p>${latest.summary || ""}</p>
          </div>
        </a>
      `;
    };

    try {
      const cachedTikita = JSON.parse(localStorage.getItem("hobiknows_tikita_cache_v1") || "[]");
      if (cachedTikita.length > 0) updateTikitaCard(cachedTikita[0]);

      const res = await fetch("https://api.github.com/repos/Mike20260810/hobiknows-web/contents/posts/tikita");
      if (res.ok) {
        const files = await res.json();
        const mdFiles = files.filter((f) => f.name.endsWith(".md"));
        if (mdFiles.length > 0) {
          const items = await Promise.all(
            mdFiles.map(async (file) => {
              const r = await fetch(file.download_url);
              const { meta } = parseMarkdown(await r.text());
              return meta;
            })
          );
          items.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
          localStorage.setItem("hobiknows_tikita_cache_v1", JSON.stringify(items));
          updateTikitaCard(items[0]);
        }
      }
    } catch (e) {
      console.error("Failed to sync home tikita card:", e);
    }
  }

  // 1. Latest Travel Card
  if (travelCard) {
    const updateTravelCard = (latest) => {
      if (!latest) return;
      const imgSrc = latest.image
        ? latest.image.replace(/^\//, "")
        : "https://images.unsplash.com/photo-1538485399081-7191377e8241?auto=format&fit=crop&w=700&q=80";
      const isExternal = Boolean(latest.external_url);
      const href = isExternal
        ? latest.external_url
        : (latest.downloadUrl ? `article.html?path=${encodeURIComponent(latest.downloadUrl)}&back=travel` : "travel.html");
      const targetAttr = isExternal ? `target="_blank" rel="nofollow noopener noreferrer"` : "";

      travelCard.innerHTML = `
        <a href="${href}" ${targetAttr} style="text-decoration:none; color:inherit;">
          <div class="article-thumb" style="background-image:url('${imgSrc}'); background-position:center center;"></div>
          <div class="article-body">
            <div class="article-meta">
              <span class="badge pink-badge">TRAVEL</span>
              <span>${formatShortDate(latest.date)}</span>
            </div>
            <h4>${latest.title || "Seoul Beyond the Guidebook"}</h4>
            <p>${latest.summary || ""}</p>
          </div>
        </a>
      `;
    };

    try {
      const cachedTravel = JSON.parse(localStorage.getItem("hobiknows_travel_cache_v1") || "[]");
      if (cachedTravel.length > 0) updateTravelCard(cachedTravel[0]);

      const res = await fetch("https://api.github.com/repos/Mike20260810/hobiknows-web/contents/posts/travel");
      if (res.ok) {
        const files = await res.json();
        const mdFiles = files.filter((f) => f.name.endsWith(".md"));
        if (mdFiles.length > 0) {
          const items = await Promise.all(
            mdFiles.map(async (file) => {
              const r = await fetch(file.download_url);
              const { meta, body } = parseMarkdown(await r.text());
              return { ...meta, body, downloadUrl: file.download_url };
            })
          );
          items.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
          localStorage.setItem("hobiknows_travel_cache_v1", JSON.stringify(items));
          updateTravelCard(items[0]);
        }
      }
    } catch (e) {
      console.error("Failed to sync home travel card:", e);
    }
  }

  // 2. Latest Stash Card
  if (stashCard) {
    const updateStashCard = (latest) => {
      if (!latest) return;
      const imgSrc = latest.image
        ? latest.image.replace(/^\//, "")
        : "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=700&q=80";

      stashCard.innerHTML = `
        <a href="stash.html" style="text-decoration:none; color:inherit;">
          <div class="article-thumb" style="background-image:url('${imgSrc}'); background-position:center center;"></div>
          <div class="article-body">
            <div class="article-meta">
              <span class="badge pink-badge">STASH</span>
              <span>${formatShortDate(latest.date)}</span>
            </div>
            <h4>${latest.title || "Viral Desk & Travel Essentials"}</h4>
            <p>${latest.summary || ""}</p>
          </div>
        </a>
      `;
    };

    try {
      const cachedStash = JSON.parse(localStorage.getItem("hobiknows_stash_cache_v1") || "[]");
      if (cachedStash.length > 0) updateStashCard(cachedStash[0]);

      const res = await fetch("https://api.github.com/repos/Mike20260810/hobiknows-web/contents/posts/stash");
      if (res.ok) {
        const files = await res.json();
        const mdFiles = files.filter((f) => f.name.endsWith(".md"));
        if (mdFiles.length > 0) {
          const items = await Promise.all(
            mdFiles.map(async (file) => {
              const r = await fetch(file.download_url);
              const { meta } = parseMarkdown(await r.text());
              return meta;
            })
          );
          items.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
          localStorage.setItem("hobiknows_stash_cache_v1", JSON.stringify(items));
          updateStashCard(items[0]);
        }
      }
    } catch (e) {
      console.error("Failed to sync home stash card:", e);
    }
  }
}


/* ===========================
   Page Init
   =========================== */

document.addEventListener("DOMContentLoaded", () => {
  initDropdownMenus();
  loadHighlightPosts();
  loadStashItems();
  loadTravelPosts();
  loadTikitaPosts();
  loadHomeLatestInsights();
  loadHomeLatestDiscoveries();
});