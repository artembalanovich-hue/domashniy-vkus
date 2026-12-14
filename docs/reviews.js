(() => {
  const config = window.REVIEWS_CONFIG;
  const form = document.querySelector("#review-form");
  const list = document.querySelector("#review-items");
  const listStatus = document.querySelector("#reviews-status");
  const formStatus = document.querySelector("#review-form-status");
  const submitButton = form.querySelector('button[type="submit"]');

  function setStatus(element, message, isError = false) {
    element.textContent = message;
    element.classList.toggle("is-error", isError);
  }

  function isConfigured() {
    return config?.supabaseUrl && config?.supabaseAnonKey;
  }

  function apiUrl(path) {
    const projectUrl = config.supabaseUrl
      .replace(/\/rest\/v1\/?$/, "")
      .replace(/\/+$/, "");
    return `${projectUrl}/rest/v1/${path}`;
  }

  function headers(extra = {}) {
    return {
      apikey: config.supabaseAnonKey,
      ...(config.supabaseAnonKey.startsWith("sb_publishable_")
        ? {}
        : { Authorization: `Bearer ${config.supabaseAnonKey}` }),
      ...extra
    };
  }

  function renderReviews(reviews) {
    list.replaceChildren();

    if (reviews.length === 0) {
      setStatus(listStatus, "Пока нет отзывов. Будьте первым!");
      return;
    }

    setStatus(listStatus, "");
    for (const review of reviews) {
      const card = document.createElement("article");
      card.className = "review-card";

      const name = document.createElement("h4");
      name.textContent = review.name;

      const date = document.createElement("time");
      const createdAt = new Date(review.created_at);
      date.dateTime = createdAt.toISOString();
      date.textContent = createdAt.toLocaleDateString("ru-RU");

      const text = document.createElement("p");
      text.textContent = review.review;

      card.append(name, date, text);
      list.append(card);
    }
  }

  async function loadReviews() {
    const response = await fetch(
      apiUrl("reviews?select=id,name,review,created_at&order=created_at.desc&limit=50"),
      { headers: headers() }
    );
    if (!response.ok) {
      throw new Error("Не удалось загрузить отзывы.");
    }
    renderReviews(await response.json());
  }

  if (!isConfigured()) {
    setStatus(listStatus, "Отзывы скоро появятся. Форма временно настраивается.");
    form.hidden = true;
    return;
  }

  loadReviews().catch(() => {
    setStatus(listStatus, "Не удалось загрузить отзывы. Попробуйте обновить страницу.", true);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    if (data.get("website")) return;

    const name = data.get("name").trim();
    const review = data.get("review").trim();
    if (name.length < 2 || review.length < 10) {
      setStatus(formStatus, "Укажите имя (не менее 2 символов) и отзыв (не менее 10 символов).", true);
      return;
    }

    submitButton.disabled = true;
    setStatus(formStatus, "Публикуем отзыв…");
    try {
      const response = await fetch(apiUrl("reviews"), {
        method: "POST",
        headers: headers({
          "Content-Type": "application/json",
          Prefer: "return=representation"
        }),
        body: JSON.stringify({ name, review })
      });
      if (!response.ok) {
        throw new Error("Не удалось отправить отзыв.");
      }

      form.reset();
      setStatus(formStatus, "Спасибо! Ваш отзыв опубликован.");
      try {
        await loadReviews();
      } catch {
        setStatus(listStatus, "Отзыв опубликован, но список пока не обновился. Обновите страницу.", true);
      }
    } catch {
      setStatus(formStatus, "Не удалось опубликовать отзыв. Попробуйте ещё раз.", true);
    } finally {
      submitButton.disabled = false;
    }
  });
})();
