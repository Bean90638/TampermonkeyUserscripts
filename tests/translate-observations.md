# Google 翻譯驗收記錄

2026-12-15，獨立 Chrome、未登入。以 GM 替身執行 v1.6.0，停用組不注入腳本。向頁面 body 發出合成 paste，封鎖 POST，以空的讀取替身避免碰觸系統剪貼簿。每次約 800 ms 後觀察，合成事件沒有瀏覽器預設的文字插入行為。

| 依序貼入 | 停用 | 啟用 |
|---|---|---|
| 純文字 | 未攔截，原文空白 | 事件返回時未攔截，稍後原文已寫入 |
| 僅 HTML | 無變化 | 未處理，保留前文 |
| PDF 檔案 | 無變化 | 未處理，保留前文 |
| 畫布產生的 PNG 截圖替身 | 留在文字 | 攔截，切換圖片但未見翻譯 |
| PNG 附網頁網址 | 留在文字 | 攔截，留在圖片但未見翻譯 |

已重現攔截太晚，未重現「無法辨識格式」原句。攔截網路產生的 Translation error 不算格式錯誤。真實 OS 剪貼簿來源仍需與 Tampermonkey 一起驗收。

## 原生介面

在 en、zh-TW、zh-CN、ja、ko 逐一點擊四個 button[jsname] 均切到對應 op。語言控制使用 data-language-code，展開選單取可見 role=option，目標與來源展開鈕分別為 zumM6d、RCbdJd。Google 保留隱藏的舊輸入框，需比對作用區與類別。

| 類別 | 按鈕與 op | 英文頁面觀察與手動入口 |
|---|---|---|
| 文字 | bl4nBb / translate | textarea BJE2fc，可直接輸入 |
| 圖片 | SHEbFd / images | 原生接受 JPEG、PNG、WebP，選擇合成截圖後立即觀察到大型 batchexecute，必要時手動瀏覽檔案 |
| 文件 | qDeCrf / docs | 原生接受 PDF、DOCX、PPTX、XLSX。以 Chrome 產生 PDF，選檔只觀察到 log，按 vSSGHe 後才出現大型 batchexecute。手動清除 gQ2Xie |
| 網站 | n87sxd / websites | 填入 input[type=url] 後只見 log，未開頁，使用 nCAJed 提交 |

上述交付測試攔截 POST 和導覽，無法由流量大小保證 log 內容，文件仍在本機確認後才交給 Google。頁面沒有列出大小上限，以 Google 最終檢查為準。

## 離線測試

需 Node.js 22 以上、Chrome 與 Playwright。已安裝全域 @playwright/cli 時，在 Git Bash 執行下列指令。也可在外部目錄安裝 playwright，將 NODE_PATH 指向其 node_modules。測試使用獨立瀏覽器、合成剪貼簿和 GM 替身，封鎖外部請求。

```bash
NODE_PATH="$(npm root -g)/@playwright/cli/node_modules" node --test tests/translate.test.cjs
```

## v2.0.0 驗收結果

以獨立 Chrome 注入腳本和 GM 儲存、選單替身，使用合成事件。下表為 Google 翻譯英文頁面實測，四個起始類別各自開始，檢查目標輸入值、可見翻譯圖片或本機確認視窗。

| 起始類別 | 純文字 | 合成 PNG | PDF | 網址 |
|---|---|---|---|---|
| 文字 | 原文相符 | 顯示結果 | 等待確認 | 欄位相符 |
| 圖片 | 原文相符 | 顯示結果 | 等待確認 | 欄位相符 |
| 文件 | 原文相符 | 顯示結果 | 等待確認 | 欄位相符 |
| 網站 | 原文相符 | 顯示結果 | 等待確認 | 欄位相符 |

| 規格 | 驗收方式及觀察 |
|---|---|
| smart-paste | 五語實站依序貼文字、HTML、PDF、PNG、附網址圖片，再交錯貼網址與文字。最後原文一致，取消 PDF 未觸發檔案提交。日文頁再回網站仍可填入。離線計時測試涵蓋雙擊邊界。 |
| content-detection | 五語均取得 HTML 可見文字，混合圖片使用實體檔案。離線測試涵蓋未知格式與私有位址。 |
| smart-replacement | 離線檢查自動聚焦、連續替換、部分選取、網址插入、永遠替換與輸入法組字事件。 |
| language-preferences | 五語實站手動改目標後切到網站仍保留，按恢復回到繁中。英文頁另實測中文翻法文、日文及數字翻繁中。 |
| translation-modes | 原生拖放會吃掉事件卻不換圖。改為保留本機原圖後，實測輸出寬度從 300 改為 555。英文頁合成 PDF 確認前未觀察到檔案提交，確認後攔截到一次大型 batchexecute。手動選檔及網站按鈕亦已檢查，攔截後不驗證下載成品或外部網站。 |
| settings | 在不同測試頁使用同一份 GM 替身資料，連續載入兩次 v2 再回退 v1.6.0。原三項偏好依序為關、開、關，回退後選單相符。另測新裝、儲存錯誤與八種舊設定組合。 |
| user-interface | 實站 375px 寬視窗顯示工具列，設定可選 Google 提供的語言。離線測試鍵盤焦點、取消、重建與深淺色。 |
| internationalization | 實站繁中、簡中、英文、日文、韓文顯示對應按鈕。離線逐一儲存介面語系並檢查文字資源完整性。 |
| error-handling | 離線測試權限失敗、隱藏輸入框、逾時、過大文件、受阻網站及錯誤通知。測試儲存區無原文。 |

### 尚未驗證

- 未安裝真正的 Tampermonkey，尚待驗證單檔安裝、GM 沙箱與權限、更新識別、網域匹配及擴充功能環境中的 16 組操作。
- 合成事件不能涵蓋 Windows 檔案總管、通訊軟體、實體截圖工具的所有格式，未重現最初的錯誤原句。未測 Firefox、Safari、登入狀態或 Google 的其他介面版本。
- 文件 10 MiB 是腳本預檢值，沒有向 Google 上傳大型或私人文件來測出服務上限。未驗證全部 Office 格式的翻譯成品。窄螢幕下 Google 若隱藏文件類別，腳本會提示手動處理。
