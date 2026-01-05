
簡介
這是一個用於 BBC micro:bit 的 MakeCode 擴展，可以配合 INA226 電流電壓感測器使用。讓學生能夠測量電壓、電流，並使用歐姆定律計算電阻。

INA226 是一款高精度數位電源監測器，具有 I²C 介面。此擴展讓 micro:bit 的積木編程更容易使用這個感測器。

功能特點
測量匯流排電壓（0-36V）
測量電流（可配置分流電阻）
使用歐姆定律計算電阻（R = V/I）
計算功率消耗
簡單易用的積木介面
支援英文和中文積木
硬體需求
元件	數量	備註
BBC micro:bit	1	V1 或 V2
INA226 模組	1	常見的藍色模組
9V 電池	1	配合電池扣
電阻	若干	用於測試（100Ω、220Ω、330Ω 等）
麵包板	1	
杜邦線	若干	公對公、公對母
接線圖
micro:bit 與 INA226 連接
micro:bit	INA226	說明
3V	VCC	電源正極
GND	GND	接地
P19	SCL	I²C 時鐘線
P20	SDA	I²C 數據線
電路連接
9V 電池 (+)
         │
         ▼
    ┌─────────┐
    │ VIN+    │
    │         │
    │ INA226  │
    │         │
    │ VIN-    │
    └────┬────┘
         │
         ▼
    ┌─────────┐
    │  電阻    │  ← 待測元件
    └────┬────┘
         │
         ▼
    9V 電池 (-)

安裝方法
方法一：在 MakeCode 中添加擴展
打開 MakeCode for micro:bit
建立新專案或打開現有專案
點擊齒輪圖示 ⚙️ 下的 擴展
在搜尋欄中貼上此網址：
https://github.com/YOUR_USERNAME/pxt-ina226

點擊擴展以添加
方法二：手動安裝
打開 MakeCode for micro:bit
建立新專案
切換到 JavaScript 模式
點擊左下角的 Explorer
點擊 + 添加新檔案，命名為 custom.ts
複製並貼上 main.ts 中的程式碼
切換回 積木 模式
積木參考
初始化感測器
┌─────────────────────────────────────────────┐
│ 初始化 INA226 分流電阻 [0.1] 歐姆           │
└─────────────────────────────────────────────┘

初始化 INA226 感測器。分流電阻值取決於你的 INA226 模組（通常為 0.1Ω）。

讀取電壓
┌─────────────────────────┐
│ 電壓 (V)                │
└─────────────────────────┘

返回測量的電壓值（伏特）。

讀取電流
┌─────────────────────────┐
│ 電流 (mA)               │
└─────────────────────────┘

返回測量的電流值（毫安培）。

計算電阻
┌─────────────────────────┐
│ 電阻 (Ω)                │
└─────────────────────────┘

使用歐姆定律計算並返回電阻值（R = V/I）。

範例程式
基本範例：顯示電壓
blocks
input.onButtonPressed(Button.A, function () {
    basic.showNumber(INA226.voltage())
})

INA226.init(0.1)

完整範例：電壓、電流、電阻測量儀
blocks
let mode = 0

input.onButtonPressed(Button.A, function () {
    mode = (mode + 1) % 3
    if (mode == 0) {
        basic.showString("V")
    } else if (mode == 1) {
        basic.showString("I")
    } else {
        basic.showString("R")
    }
})

input.onButtonPressed(Button.B, function () {
    if (mode == 0) {
        basic.showNumber(INA226.voltage())
    } else if (mode == 1) {
        basic.showNumber(INA226.current())
    } else {
        basic.showNumber(INA226.resistance())
    }
})

INA226.init(0.1)
basic.showString("OK")

操作方法
按鈕	功能
按 A	切換模式：V（電壓）→ I（電流）→ R（電阻）
按 B	顯示當前模式的測量值
按 A+B	連續顯示所有數值
預期結果
使用 9V 電池配合不同電阻：

電阻	預期電壓	預期電流	計算電阻
100Ω	~9V	~90mA	~100Ω
220Ω	~9V	~41mA	~220Ω
330Ω	~9V	~27mA	~330Ω
470Ω	~9V	~19mA	~470Ω
故障排除
沒有讀數或顯示零
檢查所有接線連接
確保 INA226 的 VCC 連接到 3V
驗證 I²C 連接（SCL 到 P19，SDA 到 P20）
確保電路完整（電流可以流動）
讀數不正確
驗證 init() 中的分流電阻值是否與你的模組匹配
檢查 9V 電池是否有電
確保麵包板上的接觸良好
添加擴展時顯示「Request failed」
確保 GitHub 儲存庫是公開的
檢查 pxt.json 和 main.ts 是否在根目錄
驗證程式碼中沒有語法錯誤
教學用途
此擴展專為香港中二學生設計，學習內容包括：

歐姆定律（V = IR）
電路原理
電壓和電流測量
實用電子學
積木編程
授權
MIT 授權

作者
[你的名字]

Support / 支援
If you have any questions or issues, please open an issue on GitHub.

如有任何問題，請在 GitHub 上開啟 issue。
