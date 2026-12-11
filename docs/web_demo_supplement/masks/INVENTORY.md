# 遮罩盤點（LAB_CAPTURE_REQUEST §1）— 2026-12-12

產生：CA-DFDS-finals `scripts/export_web_supplement.py`（實驗室 RTX 5080 主機，原始資料 `<DATA>` = `Carla-0.10.0-Win64-Shipping/datas`）。

## 三個問題的答案

1. **三張展示圖背後的原始遮罩在哪裡？** `<DATA>/firetruck_red/Test_dataset_Focus1500cm_f1.4_f22.0_mask/T1.npy`、`T6.npy`、`T12.npy`（1.2／3.7／6.7 m），2048×1536 布林陣列。`C-C1_input_output/steps/*/1_mask.jpg` 就是由這三個檔案畫出的展示圖（`scripts/make_demo_assets.py` asset_C1）。
2. **48 張展示樣本能配到多少張原始遮罩？** **48 / 48**（缺 0 張，見 `missing.csv`）。
3. **原評測用手繪還是模型遮罩？** 手繪。遮罩由學長用 `Carla-0.10.0-Win64-Shipping/get_mask.py`（OpenCV 筆刷工具，滑鼠塗抹後存成 `T<n>.npy`）產生；論文表 8 與 480 張 RMSE 0.337 m 都是用這組手繪遮罩。全自動遮罩（YOLO11 → SAM）是另外的實驗（RESULTS 補充 H，0.310 m），不在本資料夾。

## 盤點表

| 類別 | 樣本數 | 路徑 | 說明 |
|---|---|---|---|
| 已找到且配對成功 | 48 | `<DATA>/firetruck_<色>/Test_dataset_Focus1500cm_f1.4_f22.0_mask/T<n>.npy` | 原圖 `<DATA>/firetruck_<色>/Test_dataset_Focus1500cm_f1.4_f22.0/T<nn>/R/D<距離>_shot01.png`，尺寸都是 2048×1536 |
| 找到但無法確認配對 | 0 | — | — |
| 完全缺少 | 0 | — | — |

## 為什麼四個車色可以共用同一組遮罩（證據）

- 四個車色資料夾各有一份 `T1.npy`–`T12.npy`，**逐位元組相同**（12 個距離的 MD5 都一致，見 `manifest.csv` 的 `mask_md5`）。這是原資料本來的配置，不是本次複製。
- 四車色影像由同一支程式（`get_dataset2.py`）在同一地點、同一相機與目標擺放下產生，只改 `CAR_COLOR`。以梯度影像的相位相關檢查四色同距離影像的位移：最大 0.34 像素（下表），即幾何一致。
- 背景亮度在不同車色間略有差異（直方圖自動曝光隨車色改變），不影響遮罩位置。
- 1.2 m（T01）的遮罩是整張影像（車輛占滿畫面），`masks.json` 標為 `full_frame: true`。

| T | 距離 (m) | 四色遮罩相同 | 相對紅色的影像位移 (x, y) 像素 |
|---|---|---|---|
| T01 | 1.2 | 是 | green (0.15, 0.21), blue (0.18, 0.34), black (0.06, 0.04) |
| T02 | 1.7 | 是 | green (-0.1, -0.08), blue (0.06, -0.06), black (-0.13, 0.03) |
| T03 | 2.2 | 是 | green (-0.01, 0.04), blue (-0.02, 0.03), black (-0.01, 0.05) |
| T04 | 2.7 | 是 | green (0.05, -0.02), blue (0.02, -0.01), black (0.03, -0.01) |
| T05 | 3.2 | 是 | green (-0.04, 0.02), blue (-0.02, 0.01), black (-0.04, 0.03) |
| T06 | 3.7 | 是 | green (0.02, 0.02), blue (0.01, 0.0), black (0.01, 0.01) |
| T07 | 4.2 | 是 | green (0.02, -0.01), blue (0.01, -0.01), black (0.01, -0.0) |
| T08 | 4.7 | 是 | green (0.01, -0.01), blue (0.01, -0.01), black (0.01, -0.0) |
| T09 | 5.2 | 是 | green (0.0, -0.01), blue (0.0, -0.01), black (0.01, -0.0) |
| T10 | 5.7 | 是 | green (0.0, -0.01), blue (0.01, -0.01), black (0.01, -0.0) |
| T11 | 6.2 | 是 | green (0.01, -0.01), blue (0.0, -0.01), black (0.01, -0.0) |
| T12 | 6.7 | 是 | green (0.0, -0.01), blue (-0.0, -0.01), black (0.0, 0.0) |

## 檔案

- `png/`：原尺寸二值 PNG（車 255、背景 0），由 `.npy` 直接轉存，沒有縮放或修補。
- `overlay/`：960×720 疊圖（車輛紅色、外框白線、背景變暗）。
- `check_overview.jpg`：4 車色 × 12 距離配對總覽。
- `manifest.csv`：sample_id、車色、真實距離、原圖與遮罩路徑、遮罩來源、外接框、既有 CA-DFDS 估測與誤差（`results/demo/C-E1_method_compare/per_frame.csv`，論文權重＋`opt` 曲線）。
- `masks.json`：以 `masks[車色][距離]` 索引，含 `available`。
- `missing.csv`：對不到的樣本（目前沒有）。

沒有產生任何新遮罩；沒有改動既有評測數字。
