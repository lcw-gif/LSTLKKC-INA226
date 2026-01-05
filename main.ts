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
            i2cStart()
            i2cWriteByte((i2cAddr << 1) | 0)
            i2cWriteByte(reg)
            i2cWriteByte((value >> 8) & 0xFF)
            i2cWriteByte(value & 0xFF)
            i2cStop()
        } else {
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
            i2cStart()
            i2cWriteByte((i2cAddr << 1) | 0)
            i2cWriteByte(reg)
            i2cStart()
            i2cWriteByte((i2cAddr << 1) | 1)
            let high = i2cReadByte(true)
            let low = i2cReadByte(false)
            i2cStop()
            return (high << 8) | low
        } else {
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
    //% block="設定 I2C 腳位 SDA $sda SCL $scl"
    //% sda.defl=DigitalPin.P1
    //% scl.defl=DigitalPin.P2
    //% sda.fieldEditor="gridpicker"
    //% scl.fieldEditor="gridpicker"
    //% weight=100
    //% group="設定"
    export function setPins(sda: DigitalPin, scl: DigitalPin): void {
        sdaPin = sda
        sclPin = scl
        useCustomPins = true
        pins.digitalWritePin(sdaPin, 1)
        pins.digitalWritePin(sclPin, 1)
    }

    /**
     * 使用預設 I2C 腳位 (P19/P20)
     */
    //% blockId=ina226_use_default_pins
    //% block="使用預設 I2C 腳位"
    //% weight=99
    //% group="設定"
    export function useDefaultPins(): void {
        useCustomPins = false
    }

    /**
     * 初始化 INA226 感測器
     * @param shunt 分流電阻值（歐姆）
     * @param addr I2C 地址
     */
    //% blockId=ina226_init
    //% block="初始化 INA226 分流電阻 $shunt 歐姆 || I2C地址 $addr"
    //% shunt.defl=0.1
    //% addr.defl=0x40
    //% expandableArgumentMode="enabled"
    //% weight=98
    //% group="設定"
    export function init(shunt: number = 0.1, addr: number = 0x40): void {
        shuntResistor = shunt
        i2cAddr = addr
        writeRegister(REG_CONFIG, 0x4127)
        calibrationValue = Math.round(0.00512 / (0.0001 * shuntResistor))
        writeRegister(REG_CALIBRATION, calibrationValue)
        initialized = true
    }

    /**
     * 讀取匯流排電壓
     */
    //% blockId=ina226_voltage
    //% block="電壓 (V)"
    //% weight=90
    //% group="讀取"
    export function voltage(): number {
        if (!initialized) init()
        let raw = readRegister(REG_BUS_VOLTAGE)
        return Math.round((raw * 1.25 / 1000) * 100) / 100
    }

    /**
     * 讀取分流電壓
     */
    //% blockId=ina226_shunt_voltage
    //% block="分流電壓 (mV)"
    //% weight=85
    //% group="讀取"
    export function shuntVoltage(): number {
        if (!initialized) init()
        let raw = readRegister(REG_SHUNT_VOLTAGE)
        if (raw > 32767) raw = raw - 65536
        return Math.round((raw * 2.5 / 1000) * 100) / 100
    }

    /**
     * 讀取電流
     */
    //% blockId=ina226_current
    //% block="電流 (mA)"
    //% weight=80
    //% group="讀取"
    export function current(): number {
        if (!initialized) init()
        let raw = readRegister(REG_CURRENT)
        if (raw > 32767) raw = raw - 65536
        return Math.round((raw * 0.1) * 100) / 100
    }

    /**
     * 計算電阻
     */
    //% blockId=ina226_resistance
    //% block="電阻 (Ω)"
    //% weight=70
    //% group="讀取"
    export function resistance(): number {
        let v = voltage()
        let i = current()
        if (i == 0 || Math.abs(i) < 0.1) return 0
        let r = (v / (i / 1000))
        return Math.round(r * 10) / 10
    }

    /**
     * 讀取功率
     */
    //% blockId=ina226_power
    //% block="功率 (mW)"
    //% weight=75
    //% group="讀取"
    export function power(): number {
        if (!initialized) init()
        let raw = readRegister(REG_POWER)
        return Math.round((raw * 2.5) * 100) / 100
    }

    /**
     * 檢查感測器連接
     */
    //% blockId=ina226_is_connected
    //% block="INA226 已連接"
    //% weight=60
    //% group="工具"
    export function isConnected(): boolean {
        let config = readRegister(REG_CONFIG)
        return config != 0 && config != 0xFFFF
    }

    /**
     * 重置感測器
     */
    //% blockId=ina226_reset
    //% block="重置 INA226"
    //% weight=50
    //% group="工具"
    export function reset(): void {
        writeRegister(REG_CONFIG, 0x8000)
        basic.pause(10)
        initialized = false
    }

    /**
     * 讀取所有數值
     */
    //% blockId=ina226_read_all
    //% block="讀取所有數值"
    //% weight=65
    //% group="讀取"
    export function readAll(): string {
        let v = voltage()
        let i = current()
        let r = resistance()
        let p = power()
        return "V:" + v + " I:" + i + " R:" + r + " P:" + p
    }
}
