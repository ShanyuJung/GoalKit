# GoalKit

以 React、TypeScript 與 Firebase 建立的協作看板，提供工作區、卡片拖曳、成員指派、進度圖表及聊天室。

[套件與技術優化計畫](docs/technology-optimization-plan.md) 整理 Firestore 讀寫量、首頁載入與套件升級的基準、執行順序及驗收方式。

[開啟 GoalKit](https://goalkit-phi.vercel.app/)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/ui/board-dark.gif">
  <img src="docs/ui/board-light.gif" alt="在 GoalKit 看板將卡片拖到進行中，勾選待辦並完成卡片，再移到完成欄。">
</picture>

[淺色示範](docs/ui/board-light.gif) · [深色示範](docs/ui/board-dark.gif)

## 介面與操作

右上角的 **Style**（四格圖示）提供 **Classic** 經典、**Pixel** 像素和 **Soft** 柔和三種風格。寬度 808 px 以下時，按四格圖示即可在同一個面板選擇風格與 **Auto**、**Light**、**Dark**。按縮圖立即套用，或用 Tab 移入各組選項、用方向鍵切換，再按 Esc 關閉並回到按鈕。卡片詳情右上角也能切換，無須關閉正在編輯的描述。

視覺風格與 Auto／Light／Dark 可分開設定。風格只存在這個瀏覽器的 `localStorage`（`goalkit.style`），不會同步給協作者。沒有紀錄或紀錄無效時使用 Classic。若瀏覽器禁止儲存，仍可在本頁切換。

Classic 沿用綠色與分格進度條。Pixel 採用點陣背景、方角卡片與階梯狀山景。Soft 使用紫色漸層、圓角卡片、柔和分欄與連續進度條。清單底色只用來區隔欄位，任務是否完成仍以卡片勾選狀態為準。

Dashboard、工作區、看板與圖表共用左側導覽。綠底標示目前頁面，登出位於 Dashboard 側欄底部。看板窄欄只顯示圖示，滑鼠移入或用 Tab 移到圖示時會顯示完整名稱。桌機側欄底部的像素雙箭頭會隨欄寬置中，按向左雙箭頭收合，按向右雙箭頭展開。寬度 808 px 以下按左上角選單開啟側欄，選取項目、按 Esc 或點擊遮罩即可關閉。

在手機上開啟 **Progress Chart** 或 **Gantt Chart**，頂列會顯示圖表名稱，下方是目前的看板名稱。長名稱以省略號截短，讀屏軟體仍能讀到完整名稱。按選單旁的向左箭頭 **Back to Board** 可直接返回原看板，即使從圖表網址進入也適用。按最左側選單仍可切換兩種圖表。

在 Dashboard 開啟 **Profile** 後，可按 **Edit Profile** 修改姓名。按 Enter 儲存或 Esc 取消後，焦點回到編輯按鈕。按 **Copy ID** 可複製 Member ID，若瀏覽器不允許使用剪貼簿，頁面會選取 ID 供手動複製。加入工作區時只需將這組 ID 提供給擁有者。

在工作區的 **Members** 頁可查看姓名、身分與 Member ID。擁有者可貼上 ID 並按 **Add member**，或按成員旁的 **Remove** 並確認移除。成員清單載入失敗時，按 **Retry** 重新取得清單。沒有權限時會隱藏內容，並提供返回 Dashboard 的入口。

在 Dashboard 按 **View all boards** 可開啟工作區。先確認頁首的封面與工作區名稱，再從 **Boards** 下方選取看板。桌機以卡片排列，手機以單欄清單顯示。每個看板都保留完整名稱，旁邊的色塊取自名稱首字或縮寫。

工作區擁有者可按 **Boards** 旁的 **New board**，輸入 1 至 30 個字元的名稱，按 Enter 或 **Create board** 建立。按 Esc 或 **Cancel** 可取消。受邀成員可以開啟看板，畫面不會顯示建立按鈕。

在工作區按 **Chat Room** 才會開始載入訊息。訊息旁顯示發言者和本機時間。按 Enter 送出，傳送失敗時保留文字，可修正後再送出。按 **Load older messages** 載入較早的訊息，按 Esc 可關閉聊天室。連線失敗可按 **Retry** 重試。

首次開啟聊天室會額外監聽一份工作區文件，首次讀取及後續變更都會計入 Firestore 用量。收到撤權通知時，即使沒有新訊息，也會清除對話並隱藏工作區。關閉再開啟沿用原有監聽，離開工作區或切換帳號就停止。離線或分頁被瀏覽器暫停時，已載入的內容可能保留到收到通知為止。

會員 ID、篩選與編輯欄位、卡片勾選框，以及重試、升級和載入舊訊息的按鈕都會跟隨外觀設定。按 Tab 可移到勾選框，再按空白鍵切換狀態。名片同步失敗時，可在導覽列下方的提示列按 **Retry** 重試。

三段式明暗切換器在桌機顯示於頂列，手機則收在四格圖示內。螢幕、太陽和月亮圖示依序代表 Auto、Light 和 Dark。預設的 **Auto** 會即時跟隨系統外觀。選擇 **Light** 或 **Dark** 可固定外觀。偏好儲存在這個瀏覽器的 `localStorage`（`goalkit.theme`），不會寫入 Firebase。若瀏覽器封鎖儲存，仍可在本頁切換。

[翻新規範與驗收方式](docs/ui/README.md) 涵蓋公開頁面和協作看板。首頁的範例看板使用本機內容。右上角可登入或前往工作區，登入頁可直接選擇 **Forgot your password?** 寄送重設連結。

登入、註冊與重設密碼頁會沿用所選的風格和明暗。可按 Enter 送出表單，送出期間按鈕會顯示進度。註冊時會聚焦第一個需要修正的欄位，密碼須使用 6 至 20 個英文字母或數字。寄出重設連結後會在原頁顯示收信提示。

手機橫向開啟首頁時，標題與留白會縮小，讓 **Get Started** 或 **Back to Dashboard** 留在第一個畫面。

首頁的 **Website launch** 標題下方提供移欄與勾選提示。用滑鼠或觸控拖曳卡片，或按 Tab 移到卡片的欄位選單，再用方向鍵移欄。提示會顯示目的欄位與原本的完成數。試著把 **Design the pricing page** 移到 **Done**，進度仍是 1／3。此時從選單按 Shift＋Tab 回到勾選框，再按空白鍵勾選，完成數和進度條就會更新為 2／3。

按 **Reset** 或重新整理即可復原範例與提示。示範操作只保留在頁面記憶體中，不讀寫 Firebase。下方用同一個看板介紹指派、完成進度和甘特圖。

進入首頁時，兩行標題會依序淡入，範例看板的「Design the pricing page」卡片會落入 In progress 欄並彈三下，每次彈得更低。開啟系統的「減少動態效果」後，標題和卡片會直接顯示，滑鼠移入時只保留靜態提示。

介面以 **Workspace** 表示工作區、**Board** 表示看板。每個工作區可包含多個看板。既有看板網址 `/workspace/:workspaceID/project/:projectID`、Firestore 的 `projects` 集合與工作區的 `projects` 欄位保持不變，舊書籤仍可使用。

在 Dashboard 頁首按 **Create New Workspace**，輸入 1 至 40 個字元的名稱，再按 **Add new workspace**。按 Esc 或關閉按鈕可取消，焦點會回到建立按鈕。

頁首顯示工作區與看板總數。點選 **My workspaces** 或 **Shared with me** 可切換清單，鍵盤可用 Tab 移到分組後按左右方向鍵切換。兩組各自顯示數量，只有受邀工作區時會直接開啟共用清單。切換分組不影響 **Recently viewed**。

每張工作區卡片顯示看板和成員數，按名稱可開啟工作區，按下方捷徑可直接前往前兩個看板。超過兩個時，按 **View all boards** 可開啟該工作區的完整清單。例如有 12 個看板，入口會標示 **+10 more**。

在 **Find a workspace or board** 輸入部分名稱，可同時搜尋自己擁有與受邀的工作區，以及兩組中的所有看板。搜尋會忽略英文大小寫和頭尾空白。結果會標示 **Workspace** 或 **Board**。看板下方也會顯示所屬工作區和分組，方便辨別同名項目。按搜尋框內的 **×** 或在輸入時按 Esc，可回到原分組與最近瀏覽。

搜尋只比對已載入的名稱，不會另讀看板或卡片。重新確認權限時會暫時隱藏結果，收到更新後會以最新清單重新比對。搜尋文字不會寫入瀏覽器儲存空間或 Firebase，切換帳號後會清空。

Dashboard 用一個 Firestore 即時查詢取得自己擁有或受邀的工作區。等待伺服器確認權限期間不顯示快取清單，收到撤權更新後移除該工作區，監聽失敗時可按 **Retry**。離開 Dashboard 或切換帳號會停止原監聽。工作區異動與重新連線可能增加讀取量。

**工作區封面**　開啟自己擁有或受邀的工作區，按 **Change cover**（手機上為工作區名稱旁的鉛筆圖示），從 **Alpine lake**（山湖）、**Lighthouse**（海岸燈塔）與 **Orbit**（星環）選一款，再按 **Save cover**。工作區頁首和 Dashboard 卡片會一起更新。選 **Theme default** 並儲存即可還原，按 **Cancel** 或 Esc 可放棄變更。

封面偏好依帳號與工作區分開存放在這個瀏覽器的 `localStorage`。登出後保留，不會同步到其他裝置或改變其他成員的畫面。若瀏覽器無法儲存，會顯示提示，選擇只保留到重新整理分頁。圖案隨應用程式提供，不需要上傳圖片或額外讀寫 Firebase。

**Recently viewed** 顯示此帳號在這個瀏覽器最近開啟的三個工作區或看板。看板捷徑會標示 **Board** 和工作區名稱。從工作區進入看板時，捷徑會直接指向看板。重訪同一頁會移到最前面，按 **Clear** 可清除此帳號的紀錄。沒有紀錄時整區隱藏。

瀏覽紀錄只在本機 `localStorage` 的 `goalkit.recent.<uid>` 保留工作區和看板 ID，登出後保留，不跨裝置同步。名稱取自已確認權限的清單，移除的項目會在同步時從紀錄刪除。封鎖瀏覽器儲存時仍能開啟工作區。共用電腦可在登出前清除紀錄，使用同一個 demo 帳號的訪客在同一瀏覽器會共用這些捷徑。

**個人任務摘要**　在 Dashboard 側欄開啟 **My tasks**。在 **Choose boards** 中，看板依工作區分組，可跨組勾選。輸入工作區名稱可找出整組看板，輸入看板名稱可跨組搜尋。按搜尋框的 **×** 或在框內按 Esc 清除文字。

切換 **All boards** 與 **Selected** 可查看所有看板或只看已勾選的看板，兩種清單都會套用搜尋條件。下方的 **selected** 是跨組已選總數，**shown** 是目前顯示的數量。搜尋不會取消勾選。要核對全部已選項目，可清除搜尋後切到 **Selected**。

按 **Show tasks** 會讀取所有已選看板，包含搜尋時隱藏的項目。按統計數字切換清單，按任務名稱開啟原看板的卡片。按 **Edit boards** 可重新選擇範圍，按 **Cancel** 會捨棄本次修改並返回原摘要。權限失效的看板會從編輯清單及摘要中移除，取消編輯也不會恢復。

| 篩選 | 統計方式 |
| --- | --- |
| Assigned to me | 所選看板指派給目前帳號的全部卡片，包含已完成及未設定期限的任務。多人共同負責仍只算一張。 |
| Due today | 尚未勾選完成，且期限在裝置時區今天零時至明天零時前。今天較早到期的卡片仍會列出並標記 Overdue。 |
| Completed | 已勾選完成的本人任務。移到 Done 欄不會自動完成。 |

**My tasks** 依裝置時區顯示截止時間，清單上方的 **Local time** 會列出當地日期與時區。將滑鼠移到期限上可對照 UTC。例如 2027 年 1 月 1 日 00:00 UTC 到期的任務，在臺北顯示 1 月 1 日 08:00，在洛杉磯顯示 12 月 31 日 16:00。兩地的 **Due today** 會在各自的到期日列出這張卡片。

任務資料在按下 **Show tasks** 或 **Refresh** 時從伺服器讀取。舊版只讀看板文件，升級版另依指派人查詢本人卡片，空看板省略卡片查詢。切換篩選與每分鐘更新本機日期不會重讀資料。若只有部分看板成功，統計僅涵蓋已載入的部分，按 **Retry failed boards** 可單獨重試。

摘要不會持續監聽卡片變更。協作者修改任務後，按 **Refresh** 取得最新結果。Dashboard 收到工作區撤權更新後會移除該工作區的任務，權限待確認時暫時隱藏摘要。離開 **My tasks** 或切換帳號時清除選取和結果，沒有寫入瀏覽器儲存或雲端。

按 **Create New Workspace** 可在原位輸入工作區名稱，按 Esc 取消。若只有受邀工作區，會先列出受邀內容。桌機左下角可收合導覽列，收合後左側窄欄延伸到視窗底部，點擊窄欄即可展開。手機版由左上角開啟選單。
手機橫向且高度不超過 500 px 時，標題和進度會並排，縮小工具列與卡片間距。

拖曳卡片或清單時，即使前一次移動仍在儲存，也不會誤選看板上的卡片文字或清單標題。新增卡片、清單和編輯內容時，仍可正常選取與複製輸入欄內的文字。

拖曳卡片或清單放開後，畫面會立即顯示新位置。寫入成功後，即使 Firestore 的即時通知晚到，舊排序也不會讓卡片瞬間跳回。其他成員編輯的卡片內容仍會同步。若儲存失敗，看板會回復到最近收到的位置並顯示錯誤訊息。

看板標題和工作區標題使用相同的字級範圍。標題下方的清單可左右捲動，清單名稱旁的數字顯示目前符合篩選條件的卡片數。篩選面板會在按鈕正下方開啟。篩選期間會停用拖曳，按 Esc 可收起面板並保留篩選條件。

螢幕寬度 808 px 以下且看板有兩欄以上時，工具列會顯示目前欄名和序號。例如 **In progress 3/5** 表示目前是五欄中的第三欄。左右滑動會更新位置。點欄名可直接跳到指定欄，或按兩側箭頭逐欄切換。也可以按 Tab 移到 **Jump to list** 選單後用方向鍵選欄。跳欄會回到該欄頂端，空欄也能選取。

拖曳時暫停跳欄控制，仍可把卡片拖到看板邊緣捲動。使用鍵盤跨欄移動卡片時，若相鄰欄在畫面外，看板會先捲到該欄。放下後焦點跟著卡片，按 Esc 取消則回到原卡片。

按 Tab 移到卡片後，可按 Enter 開啟詳情。按空白鍵拿起卡片、用方向鍵移動，再按空白鍵放下。虛線框表示目前可放下卡片的清單。儲存失敗時會還原最近同步的順序並顯示原因。

拖曳清單標題可調整欄位順序，也可以按 Tab 移到標題後用空白鍵與方向鍵移動。各清單右上角的 **⋯** 可移動整欄卡片或刪除清單，按 Esc 關閉選單並回到按鈕。

看板右上角的像素機器人會眨眼、點頭，開啟系統的「減少動態效果」後會改用靜態圖。旁邊的進度條顯示全看板的完成比例，和進度圖表共用卡片的完成勾選狀態。移到名為 Done 的清單或套用篩選都不會改變完成比例。分享卡片時請使用完整網址。

勾選最後一張未完成的卡片後，進度會更新到 100%。關閉卡片詳情後，機器人會跳起並短暫顯示 **All cards done!**。開啟「減少動態效果」時只顯示靜態提示。重新開關卡片不會重播。初次載入、重整、空看板或刪除最後一張未完成的卡片都不會觸發慶祝。

進度圖表的 **Board schedule** 顯示整個看板的工期，取有效卡片排程中最早的開始時間和最晚的截止時間，日期以 UTC 顯示。開始前顯示還有幾天（不足一天算一天），進行中顯示已經過的時間比例，截止後顯示 **Schedule ended**。沒有有效排程時，可開啟卡片按 **Set date** 設定。工期不影響卡片完成率。

**Progress Chart** 頂端並列卡片完成率、剩餘張數與工期。任務分布圓環列出各狀態的張數和比例。每張卡片只計入一種狀態，已完成的卡片不再列為逾期。看板還沒有卡片時，按 **Go to board** 可回到原看板新增卡片。

**Cards by member** 和 **Cards by tag** 分別顯示已指派與已加標籤的卡片占總張數多少，另列未指派（**unassigned**）及無標籤（**untagged**）的張數。若整個看板都未指派或都沒有標籤，對應區塊會改列張數與操作提示。可開啟卡片，在 **Owner** 指派成員或在 **Tags** 加入標籤。

同一張卡片在每位負責人及每個標籤下各算一次。例如 4 張卡片中有 3 張已指派，其中 2 張由兩人共同負責，成員長條加總為 5，已指派仍是 3 張。統計只採計目前工作區成員與看板標籤。長名稱會換行，空間不足時可在該張圖內左右捲動，也能按 Tab 移入後用方向鍵捲動。

甘特圖的任務表、手機清單、時間軸與提示框都依 UTC 日曆日期排列。長條以日期為單位，提示框的 **Duration** 則依實際起訖時間計算。例如 23:00 到隔天 00:00 跨過午夜，實際工期為 1 小時。提示框依卡片勾選狀態顯示 0% 或 100%。升級 gantt-task-react 後，瀏覽器測試會檢查時間軸顏色、刻度間距與提示內容。

甘特圖的時間刻度預設為 **Day**。可直接點選半天、日、週、月或年，也可以用 Tab 移入刻度列後按方向鍵切換。日刻度每欄 56 px，半天刻度每欄 68 px，日期顯示為星期、月份縮寫與日，例如 `Wed, Sep 30`。年度檢視每欄只顯示一個置中的年份。焦點移到時間軸時按左右方向鍵可橫移，再按 Tab 可逐一選取任務。

**Show task list** 會依甘特圖的可用寬度調整。空間足夠時，勾選後會在左側顯示任務名稱、開始日與結束日。縮窄視窗或展開側欄後，若空間不足，任務表會自動收起。放寬後會沿用這次開啟甘特圖時的勾選狀態。

窄螢幕按 **Show task list** 可另開清單查看任務起訖日，並標示時間軸上已選取的任務。按 **Back to timeline** 或 Esc 可回到原本的時間刻度與位置。

卡片上方的標籤保留看板的標籤顏色，標題旁顯示至多兩位負責人及其餘人數。下方依內容顯示日期、描述圖示與待辦完成數。卡片內的進度條只計算待辦，與全看板的完成比例分開。

在卡片詳情的 **Priority** 選擇 **Low**（低）、**Medium**（中）或 **High**（高），會立即儲存並同步給其他成員。看板卡片以文字和一至三格圖示標示優先級。選 **No priority** 可移除標示。優先級不改變卡片位置、完成狀態或期限。

按看板的 **Filter** 可同時依卡片標題與優先級篩選。關鍵字忽略前後空白與大小寫，支援正規表示式。只有空白時不套用關鍵字。`Invalid pattern` 代表搜尋式格式有誤。**All priorities** 包含全部卡片，**No priority** 包含尚未設定的舊卡片。

按 Esc 收起面板後，工具列會保留條件，並顯示符合張數與全板總數。**No matching cards** 表示沒有符合條件的卡片，**No cards yet** 表示看板還沒有卡片。進度條仍以整個看板計算。按個別條件的 **×** 可單獨移除，按 **Clear all** 可清除全部條件並解除篩選造成的拖曳限制。鍵盤可用 Tab 選取按鈕，再按 Enter 操作。篩選使用已載入的資料，不另查詢 Firestore。

**卡片留言**　桌機可直接在待辦下方的 **Comments** 輸入文字。手機預設只顯示留言數，點 **Comments** 展開或收合，點 **Write** 可直接撰寫。收合後點 **Resume draft** 可繼續編輯。草稿只保留在目前開啟的卡片內，關閉卡片或重整頁面後會清除。

按 **Post comment** 送出。Enter 可換行，空白內容不會送出。每則最多 1,000 字元，每張卡片最多 50 則，最新留言排在最上方。滿 50 則時可先刪除自己的舊留言，騰出空間再寫。送出失敗時會保留草稿，載入失敗可按 **Retry**。

工作區成員可以查看留言，只能透過留言旁的垃圾桶刪除自己的留言，按 **Delete** 確認。刪除卡片或整欄時，該卡片或該欄所有卡片的留言也會刪除。看板的對話框圖示顯示實際留言數，沒有留言或尚未取得有效資料時不顯示。工作區聊天室的訊息不計入。

看板共用一個留言監聽，初次載入會讀取有留言的卡片所對應的文件，含留言內容。切換卡片不會新增監聽。超過 400 份留言文件時顯示上限提示，避免顯示不完整的統計。新增或刪除留言會在交易中讀取看板和留言文件，寫回或刪除該文件。刪除卡片或清單時，會逐張檢查有無留言並在同一筆交易清理。收到撤權通知後會隱藏留言，通知可能延遲。

未完成卡片在截止前 24 小時內標示 **Due soon**，超過期限顯示 **Overdue**。時間每分鐘更新。已完成卡片改用勾號與標題刪除線，不再顯示期限警示。

在卡片詳情標題旁勾選完成，若仍有未完成的待辦，請先逐項完成。桌機左欄可編輯描述或按 **Add task** 新增待辦，右欄可編輯屬性。視窗寬度不超過 720 px 時，標題下方依序顯示優先級、日期、負責人與標籤，點選即可編輯。多人或多個標籤時，第一個名稱後的「+N」代表其餘數量。卡片詳情的日期與編輯器都使用 UTC。刪除卡片請開啟右上角的 **⋯** 選單，選擇 **Delete Card** 後確認。

**共用排程**　在看板、卡片詳情、甘特圖與進度頁以 UTC 顯示。同一張卡片在不同時區仍有相同的起訖日。看板上若起訖都在 UTC 今年，只顯示月日，例如 `Dec 14`。跨年時會列出兩端的年份，例如 `Dec 31, 2026 – Jan 1, 2027 UTC`。將滑鼠移到看板日期上可查看截止時分。

卡片排程可直接輸入 UTC 時間（`YYYY-MM-DD HH:mm`），或開啟日曆選日期。選好日期後，時間欄位會自動反白，方便接著輸入時、分。截止時間必須晚於開始時間。

即時同步時，已升級看板會沿用未變動的卡片與清單，留言只重新排序有異動的討論串。略過快取或待確認的留言快照後，會從下一份有效快照重建完整清單。這項改善減少瀏覽器運算，不影響 Firestore 計費讀取。

## Spark 協作版本

本分支使用 Firebase Authentication（Email／Password）與 Cloud Firestore，移除前端對 Realtime Database 上線狀態、Storage 頭像上傳的依賴。頭像改為姓名首字，成員列顯示工作區成員，不代表正在上線。

- 保留原工作區、看板、卡片與成員 UID，沒有批次刪除或遷移雲端資料。
- 只有工作區成員與擁有者能讀取工作區資料；成員能編輯、拖曳卡片，擁有者管理成員與建立看板。
- `users/{uid}` 是私人資料，只允許本人單筆讀取及受限更新，禁止集合查詢。
- `memberProfiles/{uid}` 只含 `uid`、`displayName`。已登入且知道 UID 的人可讀取單張名片，禁止列舉整個集合。這不是同工作區限定的保密名冊。
- 登入或修改姓名時同步名片；舊成員尚未登入新版本時，顯示 `Member <UID 前六碼>`，原本卡片指派不變。
- 每次進入工作區後，首次開啟聊天室才開始監聽最近 50 則訊息。同一工作區關閉再開啟會沿用監聽，離開工作區就停止。按 **Load older messages** 每次載入最多 50 則舊訊息。

Spark 超過適用免費額度時可能無法使用服務，因此不代表能忽略資料權限或濫用風險。連結 Cloud Billing 帳戶會將專案升級為 Blaze；請保持 Spark 與未連結計費帳戶的狀態。服務額度與重設週期以 [Firebase 官方方案說明](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)為準。

工作區與看板遇到 Firestore 用量限制時會顯示 **Firestore has reached a usage limit**。遇到此提示，可到 Firebase Console 的 **Firestore Database → Usage** 查讀寫用量；權限不足或服務暫時無法使用會顯示不同提示。

## React 相容性

看板使用 `@hello-pangea/dnd` 18，保留滑鼠、鍵盤與觸控感測器。自訂樣式和瀏覽器驗收使用套件的 `data-rfd-*` 屬性。

React 與 React DOM 從 18.3.1 升級到 19.3.1，前端測試使用 Testing Library React 16 與 DOM 10。styled-components 6 使用內建型別，入口透過 StyleSheetManager 過濾原生元素上的自訂樣式屬性。

甘特圖改用支援 React 19 的 `@nikmaxott/gantt-task-react` 1.0.2，沿用 UTC 日期和行動版清單。建立工作區時用文字狀態取代 react-loading。保留 uuid 以相容不提供原生 randomUUID 的開發環境。

## 本機開發

應用程式使用 Node.js 24.12 以上的 24.x 和 Vite 8.4.6。本機開發預設使用 3000 埠，`npm start` 也能啟動同一個開發伺服器。

```sh
npm ci --ignore-scripts
npm run prepare
npm run dev
```

在根目錄建立 `.env.local`，填入 Firebase Console「專案設定 → 一般 → 你的應用程式」的 Web 設定：

```dotenv
REACT_APP_FIREBASE_API_KEY=your-web-api-key
REACT_APP_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your-project-id
REACT_APP_FIREBASE_APP_ID=your-app-id
```

`vite.config.mjs` 保留專案原本的 Firebase 環境變數前綴，所以現有 Vercel 設定可沿用。`src/firebaseAuth.ts` 仍保留舊設定欄位，應用程式目前使用 Authentication 與 Firestore。這些 Web 設定會被打包到瀏覽器，服務帳戶私鑰應保留在伺服器。正式環境需啟用 Email／Password 登入，並將正式與測試網站網域加入 Authentication 的授權網域。

路由套件使用 React Router 7.18.8。既有工作區、看板、卡片和圖表網址可直接開啟，載入深層頁面時會先顯示載入狀態。

Vite 依頁面延後載入登入、工作區、看板及圖表。甘特圖與進度圖各自在開啟時載入。未登入時首頁、登入與註冊頁只初始化 Authentication，待登入同步名片或進入需讀取資料的頁面時才載入 Firestore。正式建置沿用 Vite 預設的 500 kB 警告門檻，可用 `npm run build` 查看各檔案大小。

彈窗使用 SweetAlert2 11。應用程式透過 `showAlert` 將標題與內文當成純文字顯示，並以確認結果決定是否執行刪除或登出。

Firebase Web SDK 使用 13.5.1，專案要求 Node.js 24.12 以上的 24.x。Authentication、Firestore 的用法、Web 環境變數和本機模擬器連線方式維持相同。

進度圖表使用 Recharts 3.11.3，卡片等紀錄仍使用 UUID v4，由 `uuid` 11.1.1 產生。雙帳號瀏覽器驗收也會檢查新增卡片、圖表載入及滑鼠移到任務分布圖時顯示的分類與數量。

## Firebase 規則與部署

完整部署順序與 Git 流程見 [Git 流程與 Spark 恢復文件](docs/git-flow-and-spark-recovery.md)。規則與前端必須配套更新：**新規則會拒絕舊網站的 users 集合查詢及不設上限的聊天查詢**。

1. 在測試環境驗證此分支與根目錄 [firestore.rules](firestore.rules)。這份檔案供 Firestore 使用。
2. 在 Firebase Console 的 Firestore Database → Rules 發布核對後的規則，再發布搭配的新前端；切換期間暫停操作。
3. Realtime Database 與 Storage 維持下列拒絕規則。不要將 Firestore 規則貼到其他服務。
4. 每位既有成員登入新版本一次，以建立自己的名片。

### 升級既有看板的卡片儲存

卡片的 `priority` 欄位可省略，允許值為 `none`、`low`、`medium`、`high`。舊卡片缺少此欄位即視為未設定，無須回填。舊看板編輯與升級時由前端驗證，獨立卡片文件另由 Firestore 規則驗證。發布優先級功能前，請先更新 Firestore 規則，再部署前端，否則獨立卡片會拒絕新欄位。

卡片留言使用 `projects/{projectId}/threads/{cardId}`，舊看板和升級後的看板沿用相同文件。請先發布包含留言權限的 Firestore 規則，再部署配套前端。無須回填、另外建立計數欄位或部署 Cloud Functions。詳見[留言發布與驗收順序](docs/git-flow-and-spark-recovery.md#卡片留言發布順序)。

先發布此版 Firestore 規則，再部署配套前端。兩者都上線後，請先用測試看板驗證新增、編輯、拖曳、刪除及圖表。工作區擁有者可在舊看板成員頭像旁開啟 **⋯（Board actions）**，再按 **Upgrade card storage**。僅開啟選單不會升級。一般成員與已升級看板都不顯示此選單。看板賦予成員的編輯權限沿用原設定。

新看板與已升級的看板把每張卡片存成獨立文件。Firestore 會驗證標題、描述、完成狀態、日期範圍、位置、指派 ID、標籤 ID、檢查清單項目與允許欄位。既有看板的升級會在同一筆交易保留卡片 ID、順序和內容。若舊資料格式不符或看板超過 400 張卡，交易會失敗並保留原資料；先修正舊資料再重試。升級後請重新整理舊分頁。需要回復前端版本時，須保留能讀取新卡片文件的版本。

升級看板時，每張卡片都會新增一筆文件。新增空清單與調整欄位順序的交易只讀寫看板文件，開始拖曳的標記另計。新格式新增或編輯單卡只讀看板與該卡片。拖曳單卡會再讀取最多兩張相鄰卡片。若其他成員已移走該卡、刪除目的欄或移走全部定位用的鄰卡，會放棄本次移動並提示重試。

獨立卡片看板刪除單卡只讀看板、該卡與該卡的留言串，共 3 份文件。交易會同步更新索引、刪除卡片及其留言，遇到同時新增的留言會重試。

獨立卡片看板的 **Move all cards** 只查詢來源欄，按原有順序接到目的欄末端。**Delete list** 另讀取該欄各卡的留言串，核對確認時的卡片 ID 後才一併刪除。若清單內容已變動，請重新檢查再確認。舊格式看板、使用非標準看板 ID 或尚未辨識升級的舊分頁沿用原交易。

這兩項操作使用登入者的 Firebase ID token，透過 Firestore REST 在同一筆交易查詢並寫入，仍受既有規則限制。僅交易衝突會自動重試，最多嘗試四次。網路中斷時請先重新載入核對結果。毋須發布新規則、建立複合索引或搬移資料。

卡片沿用 0 至 399 的整數 `position`，同值依看板 `cardIds` 先後排序。新增與刪除單卡使用陣列操作，只傳異動的 ID。拖曳時若索引順序不變就略過 `cardIds`，僅更新被移動的卡片並視需要清除拖曳標記。順序有變時仍需更新完整索引。規則與儲存格式維持現況。

Realtime Database：

```json
{ "rules": { ".read": false, ".write": false } }
```

Storage：

```text
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

前端不需要部署 `functions/`。2026-12-30 唯讀查詢正式專案時，第一代 `onUserStatusChanged`（us-central1、Node.js 16）顯示 `ACTIVE`，未確認近期有觸發。線上版本未隨儲存庫更新。維持 Spark，不重部署或刪除線上函式。`firebase.json` 只設定 Firestore 規則與本機模擬器。

儲存庫保留第一代 RTDB 觸發器供離線驗證，使用 Node.js 24、Firebase Admin 14 和 Functions 7。原始版本可從 `013017c` 的 `functions/` 比對。已移除舊版部署、Shell、模擬器及線上日誌指令。下列測試以虛構專案與讀寫替身確認觸發路徑、狀態合併與過期事件處理，無須雲端憑證。

```sh
npm ci --prefix functions --ignore-scripts
npm audit --prefix functions
npm test --prefix functions
```

Vercel 若顯示 `Found invalid or discontinued Node.js Version: "16.x"`，表示在編譯前就被舊執行環境設定擋住。此版本的 `engines.node` 選用支援的 Node.js 24，部署時應包含此設定。Vercel 的 Settings → Build and Deployment → Node.js Version 也建議同步設定為 24.x。版本覆蓋行為見 [Vercel 官方文件](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)。

`vercel.json` 指定 Vite 建置、`dist` 輸出和單頁應用程式路由的回退設定。Vercel 的安裝命令使用 `npm install --ignore-scripts`，並在安裝及建置時移除 npm 已不接受的 `npm_config_cache_dir` 環境變數。若想本機預覽正式建置的檔案，執行 `npm run build` 後執行 `npm run preview`。

## 新增協作成員

成員先登入新版本，在 **Profile** 複製 **Member ID**，交給工作區擁有者。擁有者在工作區的成員頁輸入該 ID 新增。原本以 email 搜尋的方式已移除，避免公開私人使用者資料。既有成員不必重新加入工作區。

## 驗證

### PR 自動檢查與相依更新

[GitHub Actions](.github/workflows/verify.yml) 在目標為 `develop` 或 `main` 的 PR 執行前端檢查和分目錄稽核。前端通過後，依序跑規則、交易與 Chrome 測試。工作流程只讀取儲存庫，模擬器使用虛構專案，不需正式 Firebase 憑證。

前端完整相依、正式相依、瀏覽器工具、Firebase 測試工具與舊版函式有通報時，稽核工作會失敗。稽核通過後會安裝舊版函式的相依套件並執行離線測試，不部署函式。這些檢查不會自行變更分支保護。

`tests/security` 僅在 Firebase CLI 的相依套件中將 `glob` 固定為 15.0.20，涵蓋 CLI 本身、archiver-utils 與 exegesis。這項暫時設定跨越上游指定的主要版本。升級 CLI 時，先試著移除這項設定並更新鎖定檔，確認 `npm audit --prefix tests/security` 無通報、規則與交易及瀏覽器測試都通過後再移除。

[Dependabot](.github/dependabot.yml) 設定進入預設分支 `main` 後，每週為前端、瀏覽器、Firebase 工具、舊版函式與 GitHub Actions 分別向 `develop` 提出版本更新。npm 次版本與修補版依目錄分組，主版本個別審查。

### Husky 提交與推送檢查

使用 `npm ci --ignore-scripts` 後執行一次 `npm run prepare`，讓 Git 啟用本機 hooks。一般的 `npm ci` 會自動執行 prepare。

- 提交前用暫存區內容跑 `npm run check`。ESLint 只要有一則警告或錯誤，或 TypeScript 檢查失敗，就會中止提交。
- 推送前針對要推送的分支版本跑 `npm run check:push`，再檢查 ESLint 和型別，並執行 Vitest、用量統計離線測試與 Vite 正式建置。測試失敗、建置失敗或 Vite 報告警告都會中止推送。

Git hooks 在暫存目錄檢查已追蹤的檔案，沿用本機安裝的套件。手動執行上述 npm 指令會檢查目前工作目錄。Playwright 和 Firestore 模擬器另依下方步驟執行。

若主機負載高，Vitest 啟動程序或單項測試逾時，可在目前終端機設定環境變數 `GOALKIT_SLOW_TESTS=1` 後重試。此模式使用兩個 `vmThreads` 工作執行緒，保留測試檔隔離，將單項測試及前後處理的逾時延長到 30 秒，關閉測試環境最多等候 60 秒。測試範圍、斷言與建置檢查不變。移除變數即可恢復預設值。

根目錄的開發工具使用 ESLint 10、TypeScript ESLint 8 與 @eslint-react，規則設定集中在 `eslint.config.mjs`。執行 `npm run lint` 檢查 TypeScript 和 React 原始碼。前端已移除未使用的 Immer 9，執行 `npm ls immer` 仍會看到 Recharts 間接使用的 Immer 11。

`npm run typecheck` 與 `npm run build` 使用 TypeScript 7.1 的 `tsc`。目前的 [typescript-eslint 仍需要 TypeScript 6 或更早版本的 API](https://typescript-eslint.io/users/dependency-versions/#typescript-7)，因此依照[微軟的並行安裝方式](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6-0)，將 TypeScript 7 安裝為 `@typescript/native`，並以 `typescript` 名稱安裝 `@typescript/typescript6` 相容套件。執行 `npm ci` 即可安裝兩者。用 `npm exec -- tsc --version` 查看實際編譯器版本。

```sh
npm run lint
npm test
npm run build
npm audit
npm audit --omit=dev
```

`npm test` 使用 Vitest 的 `vmThreads` 執行前端測試，保留測試檔隔離。需要比較不同執行方式時可用 `npm test -- --pool=forks`。開發時可用 `npm run test:watch` 持續重跑。正式建置前會執行 TypeScript 型別檢查。

卡片期限顏色與工期、任務分布圖共用每分鐘更新的時間，開著看板或圖表也會反映逾期狀態。

`npm audit` 檢查根目錄鎖定檔的全部相依套件，`npm audit --omit=dev` 檢查正式相依套件。更新 ESLint 與相關外掛後，這兩項掃描當下均為 0 項通報。另有獨立鎖定檔的子目錄須各自執行掃描。

規則、交易與瀏覽器測試共用 Java 25、Firebase CLI 16.0.1 與 Firestore Emulator 1.23.0。先用 `java -version` 確認終端機使用 Java 25，再重新安裝 `tests/security` 的套件。規則測試使用 Firebase SDK 13.5.1、`@firebase/rules-unit-testing` 6.0.0、`demo-goalkit-security` 與 `127.0.0.1:8088`，不需要正式專案帳密。首次執行會下載模擬器。

```sh
cd tests/security
npm ci --ignore-scripts
npm test
```

測試涵蓋跨工作區存取、拖曳寫入、移除成員後撤權、私人資料與名片欄位限制、聊天作者與分頁限制，以及前端名片同步和舊資料 fallback。前端回歸測試也會模擬切換帳號、聊天室、工作區與看板圖表，確認舊的查詢結果或監聽回呼不會覆蓋目前畫面。聊天權限變更時會清除上一段監聽的分頁結果。甘特圖和分布圖測試會確認最後一個清單移除後清空圖表，以及移除成員或標籤後重新計算圖表寬度。註冊表單測試會確認 Firebase 回傳的 email 錯誤會保留至使用者修改 email。

個人任務摘要的單元測試涵蓋多人指派、跨看板相同 ID、當地午夜與缺少期限的情況。規則測試也會確認升級版看板能依指派人查詢，以及工作區移除成員後會拒絕該查詢。

### 本機看板交易量測

安裝根目錄與 `tests/security` 的套件後，在根目錄執行 `npm run test:transactions`。規則、交易和瀏覽器三組測試共用本機 8088 埠，請依序執行。交易測試使用虛構的 `demo-goalkit-security`，直接呼叫前端看板程式與本機 Firestore 模擬器。

測試涵蓋舊看板、10／100／399／400 張獨立卡片的看板，以及兩位成員同時移動與編輯造成的交易重試。每次嘗試分開統計文件讀取、寫入與刪除，另列交易外的拖曳標記。這些數字包含未提交的嘗試，不包含測試資料準備、重讀驗證、規則額外讀取或即時監聽。詳見[交易讀寫量](docs/technology-optimization-plan.md#交易讀寫量)。

交易與整欄瀏覽器案例會把每次測試的統計附加至 `coverage/firestore-usage.jsonl`。在 GitHub Actions 中也會寫入工作摘要。可按操作、卡片數及時間比較讀寫與重試次數，檔案不包含卡片內容、帳號或憑證。

### 查看正式專案用量

使用 Node 24 和已安裝的 `tests/security` 工具，先確認 Firebase CLI 的預設登入帳號有指定專案的 `monitoring.timeSeries.list` 權限。在根目錄使用以下指令，將 `PROJECT_ID` 換成專案 ID。

```sh
npm run usage -- PROJECT_ID
npm run usage -- PROJECT_ID --watch
```

單次查詢會顯示截至五分鐘前的 24 小時內，指定專案的文件讀取、寫入及刪除次數。時間採 UTC，沒有樣本時顯示「無資料」。`--watch` 每 15 分鐘查一次，將時間和彙總數字附加至本機的 `coverage/firestore-cloud-PROJECT_ID.jsonl`，按 Ctrl+C 停止。時間窗會重疊，請勿將多列直接加總。

指令只讀取 [Cloud Monitoring 指標](https://firebase.google.com/docs/firestore/monitor-usage)，不讀文件內容、不啟用服務。統計無法直接換算每日剩餘免費額度。存取沿用鎖定版本 Firebase CLI 的內部登入模組，更新 CLI 時需另行驗證。GitHub Actions 僅跑離線測試，不查詢正式專案。

### 本機雙帳號瀏覽器測試

先安裝根目錄與 `tests/security` 的相依套件，並準備 Java 25 和 Chrome。從根目錄執行：

```sh
npm ci --ignore-scripts --prefix tests/browser
npm test --prefix tests/browser
```

這組測試會啟動本機網站和 Firebase Authentication／Firestore 模擬器，使用 `demo-goalkit-browser` 及兩個獨立的 Chrome 工作階段。舊看板和升級後的看板都會測試兩位成員同時拖曳與編輯同一張卡片，確認拖曳提示在放下後清除、鍵盤焦點回到移動後的卡片、重新載入後的位置和標題都正確，以及關鍵字篩選後能恢復完整卡片清單。升級測試也會核對檢查清單原文。瀏覽器主控台出現警告、例外或 HTTP 錯誤時，測試會失敗。模擬器使用本機測試資料，不需正式帳密。若使用 Microsoft Edge，將環境變數 `GOALKIT_BROWSER_CHANNEL` 設為 `msedge`。

另有兩個案例會刻意攔截本機 Firestore 交易並回傳 403，這時預期會看到拒絕儲存的警告。舊版和升級後的看板都應清除拖曳標記、恢復同步順序，鍵盤操作時關閉警告會回到原卡片。重整後也會再核對各欄的卡片順序。

UI 驗收涵蓋三款風格、明暗偏好、桌機與手機直橫向版面，並抽測一般文字對比至少 4.5:1。切換風格時也會檢查草稿、篩選、捲動位置與 Firestore 請求。聊天室測試在 `tests/browser/test-results` 的個案目錄寫入 `revocation.json`。本機移除成員後，閒置分頁須在兩秒內顯示拒絕存取並清除舊訊息，過程中不送出訊息或重新整理。

瀏覽器測試也會實際建置並開啟首頁、登入與註冊頁。首頁範例移欄後，測試會確認焦點回到選單，再按 Shift＋Tab 回到勾選框，按空白鍵驗證進度更新為 2／3。測試同時檢查操作範例時不下載 Firestore、首頁 JavaScript 逐檔 gzip 合計低於第一階段的 298,711 bytes、單檔原始大小在 500 kB 以內，且主控台無警告。測試用 Firestore 模擬器採用長輪詢。

規則測試會統計經斷言確認的預期拒絕次數，其他警告照常輸出。規則、交易與瀏覽器測試請依序執行。每組結束後會透過 `/shutdown` 關閉本機 Firestore 模擬器。若關閉期間連線重設或中斷，仍會等到本機連接埠拒絕連線才確認停止。HTTP 錯誤、關閉逾時或測試失敗仍會讓指令失敗。

### 正式站驗收

使用可寫入的測試工作區和兩個不同帳號。帳號 A 是工作區擁有者，帳號 B 起初沒有成員資格。

1. B 先登入並從 **Profile** 取得自己的 **Member ID**。確認 B 的工作區清單沒有 A 的測試工作區，直接開啟該工作區網址也無法存取。
2. A 輸入 B 的 Member ID 新增成員。B 重新整理後應能開啟測試工作區、看板和聊天。
3. B 將測試卡片移到另一個清單後重新整理，確認位置仍然正確。使用已有超過 50 則訊息的測試聊天室確認 **Load older messages** 可以載入舊訊息。
4. A 移除 B。B 重新整理後，工作區、看板和聊天應無法再存取。

## 已知限制

- 每個工作區最多 100 位成員、100 個看板。每個看板最多 100 個清單、標籤與拖曳記錄；訊息最多 5000 字元，姓名最多 80 字元。超過限制的舊資料仍能讀取，但更新可能遭拒。
- 卡片詳情、拖曳、新增、刪除、批次移動與標籤操作使用交易。刪除標籤時，會一併清除卡片上的標籤引用。若清單在確認刪除後新增或移除了卡片，需要重新檢查並確認。同一欄位以最後一次成功寫入為準。
- 成功拖曳通常寫入看板文件兩次：開始時標記正在拖曳，放開時以同一筆交易更新位置並清除標記。
- 尚未升級的看板沿用看板文件層級的授權與前端欄位驗證。新建或升級後的看板才使用逐張卡片的規則。
- 公開 demo 帳號的使用者共享同一 UID，不能把彼此當成獨立安全身分，請勿放入私人資料。
- 免費配額可能被耗盡；本次沒有加入完整防濫用機制，也沒有全面升級舊套件。
- 本機測試通過不等於正式環境已發布；正式驗收仍需核對部署版本與雲端規則。

## 歷史設計圖

下列圖表記錄舊版架構，其中的上線狀態同步已在 Spark 版本移除。

- [功能圖](https://user-images.githubusercontent.com/96833101/207826943-ea6315c8-37a3-464f-aa76-01c526e2376d.png)
- [架構圖](https://user-images.githubusercontent.com/96833101/207832175-7dd42700-2ed4-49f4-b97c-66240ea2f41c.png)
