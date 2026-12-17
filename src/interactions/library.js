import { wrapPage } from "./page-layout.js";

const titles = ["Herbier", "Poèmes", "Florilegium", "Les fleurs", "Souvenirs"];
const pagesPerBook = 8;
const key = "florilegium.books.v1";

function fromLink() {
  const encoded = new URLSearchParams(location.hash.slice(1)).get("carti");
  if (!encoded) return null;
  try {
    const bytes = Uint8Array.from(atob(encoded), (c) =>
      c.charCodeAt(0),
    );
    const data = JSON.parse(new TextDecoder().decode(bytes));
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

export function library(config) {
  const snapshot = fromLink();
  const defaults = titles.map((_, i) =>
    Array.from({ length: pagesPerBook }, (_, p) =>
      String(config.carti?.[i]?.pagini?.[p] ?? ""),
    ),
  );
  let drafts = {};
  try {
    drafts = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  const books = defaults.map((rows, i) =>
    rows.map((value, p) => {
      const text = snapshot ? snapshot[i]?.[p] : drafts[i + "/" + p];
      return typeof text === "string" ? text : value;
    }),
  );
  function save(i, p, text) {
    if (snapshot) return;
    // Merge individual pages so another tab can edit a different page.
    const latest = JSON.parse(localStorage.getItem(key) || "{}");
    latest[i + "/" + p] = text;
    localStorage.setItem(key, JSON.stringify(latest));
    books[i][p] = text;
  }
  function link() {
    const url = new URL(location.href);
    const bytes = new TextEncoder().encode(JSON.stringify(books));
    const fields = new URLSearchParams(url.hash.slice(1));
    fields.set("carti", btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")));
    url.hash = fields.toString();
    return url.href;
  }
  window.addEventListener("storage", (event) => {
    if (snapshot || event.key !== key) return;
    let latest;
    try {
      latest = JSON.parse(event.newValue || "{}");
    } catch {
      return;
    }
    books.forEach((rows, i) =>
      rows.forEach((_, p) => {
        rows[p] = latest[i + "/" + p] ?? defaults[i][p];
      }),
    );
  });
  return { titles, books, save, link, shared: !!snapshot };
}

export function bookDialogs(book, library, config) {
  const editor = document.querySelector("#pageEditor");
  const field = editor.querySelector("textarea");
  const problem = editor.querySelector("[role=status]");
  editor.querySelector("[data-cancel]").onclick = () => editor.close();
  editor.querySelector("[data-save]").onclick = () => {
    if (!wrapPage(field.value)) {
      problem.textContent =
        "Textul depășește această pagină. Continuă pe pagina următoare.";
      return;
    }
    try {
      book.write(field.value);
      editor.close();
    } catch {
      problem.textContent =
        "Browserul nu a putut salva. Păstrează o copie a textului.";
    }
  };
  const share = document.querySelector("#bookShare");
  const url = share.querySelector("input");
  share.querySelector("[data-close]").onclick = () => share.close();
  share.querySelector("[data-copy]").onclick = async () => {
    url.focus();
    url.select();
    try {
      await navigator.clipboard.writeText(url.value);
    } catch {
      if (!document.execCommand("copy")) return;
    }
    share.querySelector("[role=status]").textContent = "Link copiat.";
  };
  share.querySelector("[data-export]").onclick = () => {
    const data = {
      ...config,
      carti: library.titles.map((titlu, i) => ({
        titlu,
        pagini: library.books[i],
      })),
    };
    const href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = href;
    a.download = "cadou.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 10000);
  };
  return {
    edit() {
      editor.querySelector("h2").textContent =
        book.title + " · Pagina " + (book.page + 1);
      problem.textContent = "";
      field.value = book.text;
      editor.showModal();
      field.focus();
    },
    share() {
      url.value = library.link();
      share.querySelector("[role=status]").textContent = "";
      share.showModal();
    },
  };
}

