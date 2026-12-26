"use strict";
const translations = {
  "zh-Hant": {
    title:"反 2048", lead:"滑動棋盤，讓相同數字合併成一半。兩個 1/2 合併後消失。",
    start:"開始", custom:"自訂", achievements:"成就", achievementName:"消失的1/2", achievementCondition:"讓兩個1/2合併",
    emptyName:"空", emptyCondition:"棋盤清空", emptyUnlocked:"成就解鎖：空",
    customGame:"自訂遊戲", boardSize:"棋盤大小", initial:"起始方塊數字", customStart:"用此設定開始",
    controls:"電腦使用 WASD 或方向鍵，手機在棋盤上滑動。", home:"首頁", score:"分數", best:"最佳", next:"下個方塊",
    undo:"↶ 復原", restart:"重新開始", failDescription:"棋盤已經無法繼續移動。", close:"關閉",
    locked:"尚未解鎖", unlocked:"已解鎖", achievementUnlocked:"成就解鎖：消失的1/2",
    ready:"使用 WASD、方向鍵，或在棋盤上滑動。", cleared:"棋盤清空！遊戲繼續。", stuck:"無法繼續移動。",
    moved:"方塊已移動。", undone:"已復原上一手。", gained:"合併得分", board:"遊戲棋盤", cell:"列"
  },
  ja: {
    title:"逆 2048", lead:"同じ数字を合わせて半分にします。1/2 が二つ合わさると消えます。",
    start:"開始", custom:"カスタム", achievements:"実績", achievementName:"消える1/2", achievementCondition:"二つの1/2を合体させる",
    emptyName:"空", emptyCondition:"盤面を空にする", emptyUnlocked:"実績解除：空",
    customGame:"カスタムゲーム", boardSize:"盤面サイズ", initial:"開始タイルの数字", customStart:"この設定で開始",
    controls:"PC は WASD または矢印キー、スマホは盤面をスワイプ。", home:"ホーム", score:"スコア", best:"ベスト", next:"次のタイル",
    undo:"↶ 戻す", restart:"やり直す", failDescription:"これ以上動かせません。", close:"閉じる",
    locked:"未解除", unlocked:"解除済み", achievementUnlocked:"実績解除：消える1/2",
    ready:"WASD、矢印キー、または盤面のスワイプで操作します。", cleared:"盤面を空にしました！ゲームは続きます。", stuck:"これ以上動かせません。",
    moved:"タイルを移動しました。", undone:"一手戻しました。", gained:"合体スコア", board:"ゲーム盤", cell:"行"
  },
  en: {
    title:"Reverse 2048", lead:"Slide matching tiles to halve them. Two 1/2 tiles disappear when merged.",
    start:"Start", custom:"Custom", achievements:"Achievements", achievementName:"Vanishing 1/2", achievementCondition:"Merge two 1/2 tiles",
    emptyName:"Empty", emptyCondition:"Clear the board", emptyUnlocked:"Achievement unlocked: Empty",
    customGame:"Custom game", boardSize:"Board size", initial:"Starting tile value", customStart:"Start with settings",
    controls:"Use WASD or arrow keys on PC, or swipe the board on mobile.", home:"Home", score:"Score", best:"Best", next:"Next tile",
    undo:"↶ Undo", restart:"Restart", failDescription:"No moves remain on the board.", close:"Close",
    locked:"Locked", unlocked:"Unlocked", achievementUnlocked:"Achievement unlocked: Vanishing 1/2",
    ready:"Use WASD, arrow keys, or swipe the board.", cleared:"Board cleared! Keep playing.", stuck:"No moves remain.",
    moved:"Tiles moved.", undone:"Last move undone.", gained:"Merge score", board:"Game board", cell:"Row"
  }
};
let language = "zh-Hant";
try { const saved = localStorage.getItem("reverse2048-language"); if (translations[saved]) language = saved; } catch (_) {}
function t(key) { return translations[language][key] || key; }
function applyLanguage() {
  document.documentElement.lang = language;
  document.title = t("title");
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.getElementById("fail-close").setAttribute("aria-label", t("close"));
  document.getElementById("board").setAttribute("aria-label", t("board"));
  document.querySelectorAll("[data-lang]").forEach(el => el.setAttribute("aria-pressed", String(el.dataset.lang === language)));
}
function setLanguage(value) {
  if (!translations[value]) return;
  language = value;
  try { localStorage.setItem("reverse2048-language", value); } catch (_) {}
  applyLanguage();
}
