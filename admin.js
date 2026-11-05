
import { db } from "./firebase-config.js";

import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";

// HTMLの部品
const title = document.getElementById("title");
const content = document.getElementById("content");
const author = document.getElementById("author");
const publisher = document.getElementById("publisher");
const releaseDate = document.getElementById("releaseDate");
const genre = document.getElementById("genre");
const synopsis = document.getElementById("synopsis");
const recommendation = document.getElementById("recommendation");

const sendButton = document.getElementById("sendButton");
const message = document.getElementById("message");
const adminNoticeList = document.getElementById("adminNoticeList");

const imageUploadButton = document.getElementById("imageUploadButton");
const imageUploadMessage = document.getElementById("imageUploadMessage");
const imagePreview = document.getElementById("imagePreview");

let uploadedImageUrl = "";

// Cloudinary設定
const imageWidget = cloudinary.createUploadWidget(
  {
    cloudName: "m3vaioqa",
    uploadPreset: "notice_images",
    sources: ["local", "camera"],
    multiple: false,
    maxFileSize: 5000000,
    clientAllowedFormats: ["jpg", "jpeg", "png", "webp"]
  },
  (error, result) => {
    if (error) {
      console.error("画像アップロードエラー:", error);
      imageUploadMessage.textContent = "画像をアップロードできませんでした。";
      return;
    }

    if (result && result.event === "success") {
      uploadedImageUrl = result.info.secure_url;

      imagePreview.src = uploadedImageUrl;
      imagePreview.style.display = "block";

      imageUploadMessage.textContent = "画像をアップロードしました。";
    }
  }
);

// 画像選択
imageUploadButton.addEventListener("click", () => {
  imageWidget.open();
});

// 管理者用通知一覧
async function showAdminNotices() {
  adminNoticeList.textContent = "通知を読み込んでいます...";

  try {
    const snapshot = await getDocs(collection(db, "notices"));

    const notices = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data()
    }));

    notices.sort((a, b) => {
      const timeA = a.createdAt?.toMillis?.() ?? 0;
      const timeB = b.createdAt?.toMillis?.() ?? 0;
      return timeB - timeA;
    });

    adminNoticeList.replaceChildren();

    if (notices.length === 0) {
      adminNoticeList.textContent = "現在、お知らせはありません。";
      return;
    }

    notices.forEach((notice) => {
      const card = document.createElement("div");
      card.className = "notice";

      const heading = document.createElement("h3");
      heading.textContent = notice.title || "タイトルなし";

      const intro = document.createElement("p");
      intro.textContent = notice.content || "";

      card.append(heading, intro);

      if (notice.imageUrl) {
        const image = document.createElement("img");
        image.src = notice.imageUrl;
        image.alt = notice.title || "本の表紙";
        image.style.maxWidth = "150px";
        image.style.height = "auto";
        card.appendChild(image);
      }

      const deleteButton = document.createElement("button");
      deleteButton.textContent = "削除";

      deleteButton.addEventListener("click", async () => {
        if (!confirm("この通知を削除しますか？")) return;

        deleteButton.disabled = true;

        try {
          await deleteDoc(doc(db, "notices", notice.id));
          await showAdminNotices();
        } catch (error) {
          console.error(error);
          alert("通知を削除できませんでした。");
          deleteButton.disabled = false;
        }
      });

      card.appendChild(deleteButton);
      adminNoticeList.appendChild(card);
    });

  } catch (error) {
    console.error("通知読み込みエラー:", error);
    adminNoticeList.textContent = "通知を読み込めませんでした。";
  }
}

// 通知送信
sendButton.addEventListener("click", async () => {
  const titleText = title.value.trim();
  const contentText = content.value.trim();

  if (!titleText || !contentText) {
    message.textContent = "通知タイトルと紹介文を入力してください。";
    return;
  }

  sendButton.disabled = true;
  message.textContent = "送信しています...";

  try {
    await addDoc(collection(db, "notices"), {
      title: titleText,
      content: contentText,

      author: author.value.trim(),
      publisher: publisher.value.trim(),
      releaseDate: releaseDate.value,
      genre: genre.value.trim(),
      synopsis: synopsis.value.trim(),
      recommendation: recommendation.value.trim(),

      imageUrl: uploadedImageUrl,

      date: new Date().toLocaleDateString("ja-JP"),
      createdAt: serverTimestamp()
    });

    // 入力欄をリセット
    title.value = "";
    content.value = "";
    author.value = "";
    publisher.value = "";
    releaseDate.value = "";
    genre.value = "";
    synopsis.value = "";
    recommendation.value = "";

    uploadedImageUrl = "";
    imagePreview.removeAttribute("src");
    imagePreview.style.display = "none";
    imageUploadMessage.textContent = "";

    message.textContent = "お知らせを送信しました！";

    await showAdminNotices();

  } catch (error) {
    console.error("通知送信エラー:", error);
    message.textContent = "送信できませんでした。";
  } finally {
    sendButton.disabled = false;
  }
});

// ページを開いたとき
showAdminNotices();
