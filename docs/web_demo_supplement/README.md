# web_demo_supplement — 回覆 `gradio_demo/LAB_CAPTURE_REQUEST.md`（2026-12-12，實驗室 RTX 5080 主機）

本資料夾是獨立的補充素材，**沒有修改** `index.html`、`demo/` 或 `assets/` 的既有檔案；要接到主頁時再依下列路徑引用。全部由 CA-DFDS-finals 的腳本產生，請勿手改，重跑腳本即可重建。

| 需求 | 資料夾 | 狀態 | 產生腳本（CA-DFDS-finals） |
|---|---|---|---|
| §1 原始遮罩盤點與匯出 | [`masks/`](masks/INVENTORY.md) | ✅ 48 / 48 配對成功，0 缺 | `scripts/export_web_supplement.py` |
| §2 CIECAM02 通道權重互動展示 | [`weights/`](weights/index.html) | ✅ 48 個樣本，σ 以原權重重現差 0 | `scripts/export_web_supplement.py`（資料）；`weights/index.html`、`weights.js`、`weights.css`（前端） |
| §3 短片（操作／架設／使用） | [`clips/`](clips/clips.json) | ✅ 3 段 720p | `scripts/make_web_clips.py` |

## §1 遮罩（摘要，詳見 `masks/INVENTORY.md`）

- 三張展示圖背後的原始遮罩：`<DATA>/firetruck_red/Test_dataset_Focus1500cm_f1.4_f22.0_mask/T1.npy`、`T6.npy`、`T12.npy`。
- 48 張展示樣本全部配到原始遮罩。四個車色資料夾各有一份 T1–T12，逐位元組相同（原資料本來就是這樣），四色影像幾何一致（相位相關位移 < 0.4 像素）。
- 原評測使用**手繪**遮罩（`get_mask.py` 筆刷工具）。沒有產生任何新遮罩。
- `masks.json` 依 `masks[車色][距離]` 索引；`manifest.csv` 附既有 CA-DFDS 估測與誤差；`check_overview.jpg` 是 4 × 12 配對總覽。

## §2 通道權重展示（`weights/`）

- 計算方式已對照實際程式（`cadfds_core.ciecam_channels`、`laplacian_cov`、`sigma_eq5`；權重限制見 `reoptimize.py`）：J、a_c、b_c 各做 3×3 拉普拉斯 → **先加權融合**再取遮罩內標準差 σ。
- 因此單靠三個通道標準差無法重建 σ；本展示存每個樣本全解析度遮罩內的 **3×3 共變異矩陣 Σ**，σ(w) = √(wᵀΣw) 對任意權重都是精確值（不是離散檔位）。
- 重現檢查（`baseline.json`）：48 個樣本以原權重由原圖＋遮罩重算的 σ 與已發表特徵檔差 0；紅車 1.2／3.7／6.7 m 與 `steps.json` 的 σ、距離一致。
- 熱圖與通道圖是視覺化（每 4 像素取 1 點的精確響應，固定色階）；σ 一律用全解析度 Σ。
- 權重改變後的距離標示為「固定原校正曲線的探索輸出」，σ 超出校正時的範圍顯示「不適用」；正式結果（紅框）不會被覆寫。
- 灰階參考用原程式的灰階方法與灰階自己的校正曲線，並註明它不等於「只看 J」。
- 每個樣本按需載入約 0.3–0.8 MB；手機（375 px）版面已檢查。

## §3 短片（`clips/`，詳見 `clips.json`）

| 檔案 | 回答的問題 | 來源 |
|---|---|---|
| `gui_operation.mp4` | 怎麼操作 | `gui_new_v3.py --demo-record` 實際執行畫面（只擷取 GUI 視窗），近 1.7／中 3.7／遠 6.2 m |
| `camera_setup.mp4` | 怎麼架設 | CARLA 第三人稱＋俯視＋相機視角同一時刻，標出測距端點＝前車車尾 |
| `continuous_approach.mp4` | 怎麼使用 | **新渲染**的 CARLA 連續 30 fps 序列（6.7 → 1.2 m），每一幀實際推論；逐幀數字在 `continuous_approach.csv` |

關於 §3.3「沒有連續推論紀錄時不要新增實驗」：CA-DFDS-finals 的 `docs/DEMO_ASSETS.md`（C-J1／C-L1，repo 擁有者列為最優先）要求以 CARLA 重新渲染連續序列，因此本次依該文件產生了連續序列並**逐幀實際推論**（`scripts/gen_continuous.py` → `eval_continuous.py`），不是把離散影格的數字套到影片上。校正曲線、權重都沒有改，連續序列的數字和 480 張評測集分開呈現。

全部為 CARLA 模擬。高畫質原始版（1080p）在 CA-DFDS-finals `results/demo/` 與 Google Drive。
