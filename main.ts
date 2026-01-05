/**
 * INA226 電流電壓感測器擴展
 * 適用於 micro:bit MakeCode
 */

//% weight=100 color=#00A654 icon="\uf0e7" block="INA226 感測器"
namespace INA226 {
    
    // INA226 預設 I2C 地址
    const INA226_ADDRESS = 0x40
    
    // INA226 暫存器地址
    const REG_CONFIG = 0x00
    const REG_SHUNT_VOLTAGE = 0x01
    const REG_BUS_VOLTAGE = 0x02
    const REG_POWER = 0x03
    const REG_CURRENT = 0x04
    const REG_CALIBRATION = 0x05
    
    // 校準值（根據你的分流電阻調整）
    // 假設使用 0.1 歐姆分流電阻，最大電流 3.2A
    let calibrationValue = 4096
    let currentLSB = 0.0001  // 0.1mA per bit
    let shuntResistor = 0.1  // 0.1 歐姆
    
    let isInitialized = false
    
    /**
     * 寫入 16-bit 數值到暫存器
     */
    function writeRegister(reg: number, value: number): void {
        let buf = pins.createBuffer(3)
        buf[0] = reg
        buf[1] = (value >> 8) & 0xFF
        buf[2] = value & 0xFF
        pins.i2cWriteBuffer(INA226_ADDRESS, buf)
    }
    
    /**
     * 從暫存器讀取 16-bit 數值
     */
    function readRegister(reg: number): number {
        pins.i2cWriteNumber(INA226_ADDRESS, reg, NumberFormat.UInt8BE)
        let result = pins.i2cReadNumber(INA226_ADDRESS, NumberFormat.UInt16BE)
        return result
    }
    
    /**
     * 初始化 INA226 感測器
     * @param shuntR 分流電阻值（歐姆），例如 0.1
     */
    //% blockId=ina226_init
    //% block="初始化 INA226 分流電阻 %shuntR 歐姆"
    //% shuntR.defl=0.1
    //% weight=100
    export function init(shuntR: number): void {
        shuntResistor = shuntR
        
        // 設定配置暫存器
        // 平均次數: 16, 轉換時間: 1.1ms, 連續測量模式
        let config = 0x4127
        writeRegister(REG_CONFIG, config)
        
        // 計算並設定校準值
        // Cal = 0.00512 / (Current_LSB * R_shunt)
        currentLSB = 0.001  // 1mA per bit
        calibrationValue = Math.floor(0.00512 / (currentLSB * shuntResistor))
        writeRegister(REG_CALIBRATION, calibrationValue)
        
        isInitialized = true
        basic.pause(10)
    }
    
    /**
     * 讀取匯流排電壓（伏特）
     */
    //% blockId=ina226_read_voltage
    //% block="讀取電壓 (V)"
    //% weight=90
    export function readVoltage(): number {
        if (!isInitialized) {
            init(0.1)
        }
        let raw = readRegister(REG_BUS_VOLTAGE)
        // INA226 電壓 LSB = 1.25mV
        let voltage = raw * 0.00125
        return Math.round(voltage * 100) / 100
    }
    
    /**
     * 讀取分流電壓（毫伏）
     */
    //% blockId=ina226_read_shunt_voltage
    //% block="讀取分流電壓 (mV)"
    //% weight=85
    export function readShuntVoltage(): number {
        if (!isInitialized) {
            init(0.1)
        }
        let raw = readRegister(REG_SHUNT_VOLTAGE)
        // 處理負數（二補數）
        if (raw > 32767) {
            raw = raw - 65536
        }
        // INA226 分流電壓 LSB = 2.5μV
        let shuntVoltage = raw * 0.0025
        return Math.round(shuntVoltage * 100) / 100
    }
    
    /**
     * 讀取電流（毫安培）
     */
    //% blockId=ina226_read_current
    //% block="讀取電流 (mA)"
    //% weight=80
    export function readCurrent(): number {
        if (!isInitialized) {
            init(0.1)
        }
        let raw = readRegister(REG_CURRENT)
        // 處理負數（二補數）
        if (raw > 32767) {
            raw = raw - 65536
        }
        let current = raw * currentLSB * 1000  // 轉換為 mA
        return Math.round(current * 10) / 10
    }
    
    /**
     * 讀取功率（毫瓦）
     */
    //% blockId=ina226_read_power
    //% block="讀取功率 (mW)"
    //% weight=70
    export function readPower(): number {
        if (!isInitialized) {
            init(0.1)
        }
        let raw = readRegister(REG_POWER)
        // Power LSB = 25 * Current_LSB
        let power = raw * 25 * currentLSB * 1000  // 轉換為 mW
        return Math.round(power * 10) / 10
    }
    
    /**
     * 用歐姆定律計算電阻值
     */
    //% blockId=ina226_calculate_resistance
    //% block="計算電阻 (Ω)"
    //% weight=60
    export function calculateResistance(): number {
        let voltage = readVoltage()
        let current = readCurrent() / 1000  // 轉換為安培
        if (current <= 0.0001) {
            return 0  // 避免除以零
        }
        let resistance = voltage / current
        return Math.round(resistance * 10) / 10
    }
}
