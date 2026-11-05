
import { db } from "./firebase-config.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";

// HTMLの部品
const noticeList = document.getElementById("noticeList");
const reloadButton = document.getElementById("reloadButton");

// お知らせを保存しておく配列
let savedNotices = [];

// 一覧を表示する
function showNotices() {
  reloadButton.hidden = false;
  noticeList.replaceChildren();

  if (savedNotices.length === 0) {
    noticeList.textContent = "現在、お知らせはありません。";
    return;
  }

  savedNotices.forEach((notice) => {
    const card = document.createElement("div");
    card.className = "notice";
    card.style.cursor = "pointer";

    // 日付
    const date = document.createElement("p");
    date.className = "date";
    date.textContent = notice.date || "";

    // 表紙画像
    if (notice.imageUrl) {
      const image = document.createElement("img");
      image.src = notice.imageUrl;
      image.alt = notice.title || "本の表紙";
      image.style.display = "block";
      image.style.width = "100%";
      image.style.maxWidth = "180px";
      image.style.height = "auto";
      image.style.margin = "10px auto";
      image.style.borderRadius = "8px";
      image.loading = "lazy";

      card.appendChild(image);
    }

    // タイトル
    const title = document.createElement("h3");
    title.textContent = notice.title || "タイトルなし";

    // 短い紹介文
    const content = document.createElement("p");
    content.textContent = notice.content || "";

    // 詳細画面への案内
    const guide = document.createElement("p");
    guide.textContent = "詳しく見る ＞";

    card.append(date, title, content, guide);

    // クリックで詳細画面へ
    card.addEventListener("click", () => {
      showDetail(notice);
    });

    // キーボード操作にも対応
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        showDetail(notice);
      }
    });

    noticeList.appendChild(card);
  });
}

// 詳細情報の項目を作る
function addDetailItem(label, value) {
  const item = document.createElement("div");
  item.style.marginBottom = "15px";

  const heading = document.createElement("h3");
  heading.textContent = label;

  const text = document.createElement("p");
  text.textContent = value || "未登録";

  item.append(heading, text);
  noticeList.appendChild(item);
}

// 本の詳細画面を表示する
function showDetail(notice) {
  noticeList.replaceChildren();

  // 一覧に戻るボタン
  reloadButton.hidden = true;

  const backButton = document.createElement("button");
  backButton.textContent = "← お知らせ一覧に戻る";
  backButton.addEventListener("click", showNotices);

  noticeList.appendChild(backButton);

  // 表紙画像
  if (notice.imageUrl) {
    const image = document.createElement("img");
    image.src = notice.imageUrl;
    image.alt = notice.title || "本の表紙";
    image.style.display = "block";
    image.style.width = "100%";
    image.style.maxWidth = "250px";
    image.style.height = "auto";
    image.style.margin = "20px auto";
    image.style.borderRadius = "8px";

    noticeList.appendChild(image);
  }

  // タイトル
  const title = document.createElement("h2");
  title.textContent = notice.title || "タイトルなし";
  noticeList.appendChild(title);

  // 紹介文
  addDetailItem("紹介文", notice.content);

  // 詳細情報
  addDetailItem("著者", notice.author);
  addDetailItem("出版社", notice.publisher);

  // 発売日を日本語表記にする
  let releaseDate = notice.releaseDate || "未登録";

  if (notice.releaseDate) {
    const parts = notice.releaseDate.split("-");
    if (parts.length === 3) {
      releaseDate = `${Number(parts[0])}年${Number(parts[1])}月${Number(parts[2])}日`;
    }
  }

  addDetailItem("発売日", releaseDate);
  addDetailItem("ジャンル", notice.genre);
  addDetailItem("あらすじ", notice.synopsis);
  addDetailItem("おすすめポイント", notice.recommendation);

  // 日付
  addDetailItem("お知らせ日", notice.date);
}

// Firebaseからお知らせを読み込む
async function loadNotices() {
  reloadButton.disabled = true;
  noticeList.textContent = "お知らせを読み込んでいます...";

  try {
    const noticesRef = collection(db, "notices");
    const snapshot = await getDocs(noticesRef);

    savedNotices = snapshot.docs.map((docData) => ({
      id: docData.id,
      ...docData.data()
    }));

    // 新しいお知らせを先に表示
    savedNotices.sort((a, b) => {
      const timeA = a.createdAt?.toMillis?.() ?? 0;
      const timeB = b.createdAt?.toMillis?.() ?? 0;

      if (timeA !== timeB) {
        return timeB - timeA;
      }

      return (b.date || "").localeCompare(a.date || "");
    });

    showNotices();

  } catch (error) {
    console.error("お知らせの読み込みエラー:", error);

    noticeList.textContent =
      "お知らせを読み込めませんでした。時間をおいて再度お試しください。";

  } finally {
    reloadButton.disabled = false;
  }
}

// 更新ボタン
reloadButton.addEventListener("click", loadNotices);

// ページを開いたとき
loadNotices();
