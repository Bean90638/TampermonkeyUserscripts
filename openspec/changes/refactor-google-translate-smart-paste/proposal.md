# Proposal

## Why

使用者偶爾在貼上時遇到「無法辨識格式」。v1.6.0 延後攔截文字事件，圖片則交由 Google 再讀一次剪貼簿，兩者都可能使貼上結果受時序影響，實際根因尚待重現。

## What Changes

- 每次貼上只處理一份快照，優先辨識文件與圖片，無法辨識時嘗試可讀文字。連續操作以最後一次為準。
- 支援從任一翻譯類別切換到文字、圖片、文件或網站。文件與網站各自預設等待確認，允許分別開啟自動翻譯。
- **BREAKING** 以智慧替換、永遠替換及關閉文字替換取代舊清除開關。智慧替換尊重游標與選取範圍，舊版關閉清除時的固定附加與拒絕換圖行為將改變。
- 依環境及個人偏好選擇翻譯語言。手動接管維持至重新整理或按下恢復按鈕。
- 加入工具列、整合設定視窗及繁中、簡中、英、日、韓五種介面。保留雙擊 ESC 清除。

## Capabilities

### New Capabilities

- `smart-paste` 貼上事件、操作順序、取消與清除。
- `content-detection` 剪貼簿格式優先順序、網址及文字備援。
- `smart-replacement` 編輯意圖、選取範圍與替換策略。
- `language-preferences` 語言偏好、手動接管與恢復。
- `translation-modes` 四類翻譯交付及確認時機。
- `settings` 本機偏好、相依性與舊版遷移。
- `user-interface` 工具列、設定視窗與可及性。
- `internationalization` 介面語系選擇、翻譯完整性及備援。
- `error-handling` 失敗復原、通知與內容隱私。

### Modified Capabilities

## Impact

實作將更新 `src/google-translate-smart-paste.user.js`、README 與測試。維持單檔安裝及既有 Tampermonkey 儲存與選單介面，無外部框架或新增翻譯服務。原生檔案交付、語言控制和開頁行為須在 Google 翻譯實測。其他腳本不受影響。
