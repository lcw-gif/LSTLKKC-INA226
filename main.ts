/**
 * INA226 Current/Voltage Sensor Extension
 * Supports custom I2C pins
 */
//% weight=100 color=#00A654 icon="\uf0e7" block="INA226"
namespace INA226 {
    const REG_CONFIG = 0x00
    const REG_SHUNT_VOLTAGE = 0x01
    const REG_BUS_VOLTAGE = 0x02
    const REG_POWER = 0x03
    const REG_CURRENT = 0x04
    const REG_CALIBRATION = 0x05

    let i2cAddr = 0x40
    let shuntResistor = 0.1
    let calibrationValue = 0
    let initialized = false

    let sdaPin: DigitalPin = DigitalPin.P20
    let sclPin: DigitalPin = DigitalPin.P19
    let useCustomPins = false

    function i2cDelay(): void {
        control.waitMicros(5)
    }

    function i2cStart(): void {
        pins.digitalWritePin(sdaPin, 1)
        pins.digitalWritePin(sclPin, 1)
        i2cDelay()
        pins.digitalWritePin(sdaPin, 0)
        i2cDelay()
        pins.digitalWritePin(sclPin, 0)
        i2cDelay()
    }

    function i2cStop(): void {
        pins.digitalWritePin(sdaPin, 0)
        pins.digitalWritePin(sclPin, 1)
        i2cDelay()
        pins.digitalWritePin(sdaPin, 1)
        i2cDelay()
    }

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
        
        pins.setPull(sdaPin, PinPullMode.PullUp)
        pins.digitalWritePin(sclPin, 1)
        i2cDelay()
        let ack = pins.digitalReadPin(sdaPin)
        pins.digitalWritePin(sclPin, 0)
        i2cDelay()
        pins.setPull(sdaPin, PinPullMode.PullNone)
        
        return ack == 0
    }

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
     * Set custom I2C pins
     * @param sda SDA data pin
     * @param scl SCL clock pin
     */
    //% blockId=ina226_set_pins
    //% block="set I2C pins SDA $sda SCL $scl"
    //% sda.defl=DigitalPin.P1
    //% scl.defl=DigitalPin.P2
    //% sda.fieldEditor="gridpicker"
    //% scl.fieldEditor="gridpicker"
    //% weight=100
    //% group="Setup"
    export function setPins(sda: DigitalPin, scl: DigitalPin): void {
        sdaPin = sda
        sclPin = scl
        useCustomPins = true
        pins.digitalWritePin(sdaPin, 1)
        pins.digitalWritePin(sclPin, 1)
    }

    /**
     * Use default I2C pins (P19/P20)
     */
    //% blockId=ina226_use_default_pins
    //% block="use default I2C pins"
    //% weight=99
    //% group="Setup"
    export function useDefaultPins(): void {
        useCustomPins = false
    }

    /**
     * Initialize INA226 sensor
     * @param shunt Shunt resistor value in ohms
     * @param addr I2C address
     */
    //% blockId=ina226_init
    //% block="initialize INA226 shunt $shunt ohm || address $addr"
    //% shunt.defl=0.1
    //% addr.defl=0x40
    //% expandableArgumentMode="enabled"
    //% weight=98
    //% group="Setup"
    export function init(shunt: number = 0.1, addr: number = 0x40): void {
        shuntResistor = shunt
        i2cAddr = addr
        writeRegister(REG_CONFIG, 0x4127)
        calibrationValue = Math.round(0.00512 / (0.0001 * shuntResistor))
        writeRegister(REG_CALIBRATION, calibrationValue)
        initialized = true
    }

    /**
     * Read bus voltage
     */
    //% blockId=ina226_voltage
    //% block="voltage (V)"
    //% weight=90
    //% group="Read"
    export function voltage(): number {
        if (!initialized) init()
        let raw = readRegister(REG_BUS_VOLTAGE)
        return Math.round((raw * 1.25 / 1000) * 100) / 100
    }

    /**
     * Read shunt voltage
     */
    //% blockId=ina226_shunt_voltage
    //% block="shunt voltage (mV)"
    //% weight=85
    //% group="Read"
    export function shuntVoltage(): number {
        if (!initialized) init()
        let raw = readRegister(REG_SHUNT_VOLTAGE)
        if (raw > 32767) raw = raw - 65536
        return Math.round((raw * 2.5 / 1000) * 100) / 100
    }

    /**
     * Read current
     */
    //% blockId=ina226_current
    //% block="current (mA)"
    //% weight=80
    //% group="Read"
    export function current(): number {
        if (!initialized) init()
        let raw = readRegister(REG_CURRENT)
        if (raw > 32767) raw = raw - 65536
        return Math.round((raw * 0.1) * 100) / 100
    }

    /**
     * Calculate resistance
     */
    //% blockId=ina226_resistance
    //% block="resistance (Ω)"
    //% weight=70
    //% group="Read"
    export function resistance(): number {
        let v = voltage()
        let i = current()
        if (i == 0 || Math.abs(i) < 0.1) return 0
        let r = (v / (i / 1000))
        return Math.round(r * 10) / 10
    }

    /**
     * Read power
     */
    //% blockId=ina226_power
    //% block="power (mW)"
    //% weight=75
    //% group="Read"
    export function power(): number {
        if (!initialized) init()
        let raw = readRegister(REG_POWER)
        return Math.round((raw * 2.5) * 100) / 100
    }

    /**
     * Check if sensor is connected
     */
    //% blockId=ina226_is_connected
    //% block="INA226 is connected"
    //% weight=60
    //% group="Utility"
    export function isConnected(): boolean {
        let config = readRegister(REG_CONFIG)
        return config != 0 && config != 0xFFFF
    }

    /**
     * Reset sensor
     */
    //% blockId=ina226_reset
    //% block="reset INA226"
    //% weight=50
    //% group="Utility"
    export function reset(): void {
        writeRegister(REG_CONFIG, 0x8000)
        basic.pause(10)
        initialized = false
    }

    /**
     * Read all values
     */
    //% blockId=ina226_read_all
    //% block="read all values"
    //% weight=65
    //% group="Read"
    export function readAll(): string {
        let v = voltage()
        let i = current()
        let r = resistance()
        let p = power()
        return "V:" + v + " I:" + i + " R:" + r + " P:" + p
    }
}
