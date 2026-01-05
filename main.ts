/**
 * INA226 電流電壓感測器擴展
 * 支援自定義 I2C 腳位
 */
//% weight=100 color=#00A654 icon="\uf0e7" block="INA226"
namespace INA226 {
    // INA226 暫存器地址
    const REG_CONFIG = 0x00
    const REG_SHUNT_VOLTAGE = 0x01
    const REG_BUS_VOLTAGE = 0x02
    const REG_POWER = 0x03
    const REG_CURRENT = 0x04
    const REG_CALIBRATION = 0x05

    // 預設 I2C 地址
    let i2cAddr = 0x40
    
    // 分流電阻值（歐姆）
    let shuntResistor = 0.1
    
    // 校準值
    let calibrationValue = 0
    
    // 是否已初始化
    let initialized = false

    // 自定義 I2C 腳位
    let sdaPin: DigitalPin = DigitalPin.P20
    let sclPin: DigitalPin = DigitalPin.P19
    let useCustomPins = false

    /**
     * 軟體 I2C - 延遲
     */
    function i2cDelay(): void {
        control.waitMicros(5)
    }

    /**
     * 軟體 I2C - 開始信號
     */
    function i2cStart(): void {
        pins.digitalWritePin(sdaPin, 1)
        pins.digitalWritePin(sclPin, 1)
        i2cDelay()
        pins.digitalWritePin(sdaPin, 0)
        i2cDelay()
        pins.digitalWritePin(sclPin, 0)
        i2cDelay()
    }

    /**
     * 軟體 I2C - 停止信號
     */
    function i2cStop(): void {
        pins.digitalWritePin(sdaPin, 0)
        pins.digitalWritePin(sclPin, 1)
        i2cDelay()
        pins.digitalWritePin(sdaPin, 1)
        i2cDelay()
    }

    /**
     * 軟體 I2C - 寫入一個位元組
     */
    function i2cWriteByte(byte: number): boolean {
        for (let i = 0; i < 8; i++) {
            if ((byte & 0x80) != 0) {
                pins.digitalWritePin(sdaPin, 1)
            } else {
                pins.digitalWritePin(sdaPin, 0)
            }
            byte = byte << 1
            i2cDelay()
            pins.digitalWritePin(sclPin, 1)
            i2cDelay()
            pins.digitalWritePin(sclPin, 0)
            i2cDelay()
        }
        
        // 讀取 ACK
        pins.setPull(sdaPin, PinPullMode.PullUp)
        pins.digitalWritePin(sclPin, 1)
        i2cDelay()
        let ack = pins.digitalReadPin(sdaPin)
        pins.digitalWritePin(sclPin, 0)
        i2cDelay()
        pins.setPull(sdaPin, PinPullMode.PullNone)
        
        return ack == 0
    }

    /**
     * 軟體 I2C - 讀取一個位元組
     */
    function i2cReadByte(sendAck: boolean): number {
        let byte = 0
        pins.setPull(sdaPin, PinPullMode.PullUp)
        
        for (let i = 0; i < 8; i++) {
            byte = byte << 1
            pins.digitalWritePin(sclPin, 1)
            i2cDelay()
            if (pins.digitalReadPin(sdaPin) == 1) {
                byte = byte | 1
            }
            pins.digitalWritePin(sclPin, 0)
            i2cDelay()
        }
        
        // 發送 ACK 或 NACK
        pins.setPull(sdaPin, PinPullMode.PullNone)
        if (sendAck) {
            pins.digitalWritePin(sdaPin, 0)
        } else {
            pins.digitalWritePin(sdaPin, 1)
        }
        pins.digitalWritePin(sclPin, 1)
        i2cDelay()
        pins.digitalWritePin(sclPin, 0)
        i2cDelay()
        
        return byte
    }

    /**
     * 寫入暫存器（支援自定義腳位）
     */
    function writeRegister(reg: number, value: number): void {
        if (useCustomPins) {
            // 使用軟體 I2C
            i2cStart()
            i2cWriteByte((i2cAddr << 1) | 0)  // 寫入地址
            i2cWriteByte(reg)
            i2cWriteByte((value >> 8) & 0xFF)
            i2cWriteByte(value & 0xFF)
            i2cStop()
        } else {
            // 使用硬體 I2C
            let buf = pins.createBuffer(3)
            buf[0] = reg
            buf[1] = (value >> 8) & 0xFF
            buf[2] = value & 0xFF
            pins.i2cWriteBuffer(i2cAddr, buf)
        }
    }

    /**
     * 讀取暫存器（支援自定義腳位）
     */
    function readRegister(reg: number): number {
        if (useCustomPins) {
            // 使用軟體 I2C
            i2cStart()
            i2cWriteByte((i2cAddr << 1) | 0)  // 寫入地址
            i2cWriteByte(reg)
            i2cStart()  // 重複開始
            i2cWriteByte((i2cAddr << 1) | 1)  // 讀取地址
            let high = i2cReadByte(true)
            let low = i2cReadByte(false)
            i2cStop()
            return (high << 8) | low
        } else {
            // 使用硬體 I2C
            let buf = pins.createBuffer(1)
            buf[0] = reg
            pins.i2cWriteBuffer(i2cAddr, buf)
            let result = pins.i2cReadBuffer(i2cAddr, 2)
            return (result[0] << 8) | result[1]
        }
    }

    /**
     * 設定自定義 I2C 腳位
     * @param sda SDA 數據腳位
     * @param scl SCL 時鐘腳位
     */
    //% blockId=ina226_set_pins
    //% block="設定 I2C 腳位 SDA %sda SCL %scl"
    //% block.loc.en="set I2C pins SDA %sda SCL %scl"
    //% sda.defl=DigitalPin.P1
    //% scl.defl=DigitalPin.P2
    //% weight=100
    export function setPins(sda: DigitalPin, scl: DigitalPin): void {
        sdaPin = sda
        sclPin = scl
        useCustomPins = true
        
        // 初始化腳位狀態
        pins.digitalWritePin(sdaPin, 1)
        pins.digitalWritePin(sclPin, 1)
    }

    /**
     * 使用預設 I2C 腳位 (P19/P20)
     */
    //% blockId=ina226_use_default_pins
    //% block="使用預設 I2C 腳位 (P19/P20)"
    //% block.loc.en="use default I2C pins (P19/P20)"
    //% weight=99
    export function useDefaultPins(): void {
        useCustomPins = false
    }

    /**
     * 初始化 INA226 感測器
     * @param shunt 分流電阻值（歐姆），預設為 0.1
     * @param addr I2C 地址，預設為 0x40
     */
    //% blockId=ina226_init
    //% block="初始化 INA226 分流電阻 %shunt 歐姆 || I2C地址 %addr"
    //% block.loc.en="initialize INA226 shunt resistor %shunt Ω || I2C address %addr"
    //% shunt.defl=0.1
    //% addr.defl=0x40
    //% expandableArgumentMode="enabled"
    //% weight=98
    export function init(shunt: number = 0.1, addr: number = 0x40): void {
        shuntResistor = shunt
        i2cAddr = addr
        
        // 配置 INA226
        // 配置值: 0x4127
        // - 平均次數: 1
        // - 匯流排電壓轉換時間: 1.1ms
        // - 分流電壓轉換時間: 1.1ms
        // - 模式: 連續測量分流和匯流排電壓
        writeRegister(REG_CONFIG, 0x4127)
        
        // 計算並設定校準值
        // Current_LSB = Maximum Expected Current / 2^15
        // 假設最大電流為 3.2A
        // Current_LSB = 3.2 / 32768 = 0.0001 A = 0.1 mA
        // CAL = 0.00512 / (Current_LSB * Rshunt)
        // CAL = 0.00512 / (0.0001 * 0.1) = 512
        calibrationValue = Math.round(0.00512 / (0.0001 * shuntResistor))
        writeRegister(REG_CALIBRATION, calibrationValue)
        
        initialized = true
    }

    /**
     * 讀取匯流排電壓
     * @returns 電壓值（伏特）
     */
    //% blockId=ina226_voltage
    //% block="電壓 (V)"
    //% block.loc.en="Voltage (V)"
    //% weight=90
    export function voltage(): number {
        if (!initialized) {
            init()
        }
        let raw = readRegister(REG_BUS_VOLTAGE)
        // LSB = 1.25mV
        return Math.round((raw * 1.25 / 1000) * 100) / 100
    }

    /**
     * 讀取分流電壓
     * @returns 分流電壓（毫伏）
     */
    //% blockId=ina226_shunt_voltage
    //% block="分流電壓 (mV)"
    //% block.loc.en="Shunt Voltage (mV)"
    //% weight=85
    export function shuntVoltage(): number {
        if (!initialized) {
            init()
        }
        let raw = readRegister(REG_SHUNT_VOLTAGE)
        // 處理負值（二補數）
        if (raw > 32767) {
            raw = raw - 65536
        }
        // LSB = 2.5μV
        return Math.round((raw * 2.5 / 1000) * 100) / 100
    }

    /**
     * 讀取電流
     * @returns 電流值（毫安培）
     */
    //% blockId=ina226_current
    //% block="電流 (mA)"
    //% block.loc.en="Current (mA)"
    //% weight=80
    export function current(): number {
        if (!initialized) {
            init()
        }
        let raw = readRegister(REG_CURRENT)
        // 處理負值（二補數）
        if (raw > 32767) {
            raw = raw - 65536
        }
        // Current_LSB = 0.1mA
        return Math.round((raw * 0.1) * 100) / 100
    }

    /**
     * 使用歐姆定律計算電阻 (R = V / I)
     * @returns 電阻值（歐姆）
     */
    //% blockId=ina226_resistance
    //% block="電阻 (Ω)"
    //% block.loc.en="Resistance (Ω)"
    //% weight=70
    export function resistance(): number {
        let v = voltage()
        let i = current()
        
        if (i == 0 || Math.abs(i) < 0.1) {
            return 0  // 避免除以零
        }
        
        // R = V / I，電流單位從 mA 轉換為 A
        let r = (v / (i / 1000))
        return Math.round(r * 10) / 10
    }

    /**
     * 讀取功率
     * @returns 功率值（毫瓦）
     */
    //% blockId=ina226_power
    //% block="功率 (mW)"
    //% block.loc.en="Power (mW)"
    //% weight=75
    export function power(): number {
        if (!initialized) {
            init()
        }
        let raw = readRegister(REG_POWER)
        // Power_LSB = 25 * Current_LSB = 25 * 0.1mA = 2.5mW
        return Math.round((raw * 2.5) * 100) / 100
    }

    /**
     * 檢查感測器是否已連接
     * @returns 如果感測器已連接則返回 true
     */
    //% blockId=ina226_is_connected
    //% block="INA226 已連接"
    //% block.loc.en="INA226 is connected"
    //% weight=60
    export function isConnected(): boolean {
        let config = readRegister(REG_CONFIG)
        return config != 0 && config != 0xFFFF
    }

    /**
     * 重置感測器
     */
    //% blockId=ina226_reset
    //% block="重置 INA226"
    //% block.loc.en="reset INA226"
    //% weight=50
    export function reset(): void {
        // 寫入配置暫存器的 RST 位
        writeRegister(REG_CONFIG, 0x8000)
        basic.pause(10)
        initialized = false
    }

    /**
     * 讀取所有數值並以字串返回
     * @returns 格式化的測量結果字串
     */
    //% blockId=ina226_read_all
    //% block="讀取所有數值"
    //% block.loc.en="read all values"
    //% weight=65
    export function readAll(): string {
        let v = voltage()
        let i = current()
        let r = resistance()
        let p = power()
        return "V:" + v + " I:" + i + " R:" + r + " P:" + p
    }
}
