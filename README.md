# LSTLKKC-INA226
INA226 擴展 for Microbit

# INA226 for micro:bit

This extension allows you to use the INA226 current/voltage sensor with micro:bit.

## Wiring

| INA226 | micro:bit |
|--------|-----------|
| VCC    | 3V        |
| GND    | GND       |
| SDA    | Pin 20    |
| SCL    | Pin 19    |

## Usage

### Initialize the sensor
First, initialize the sensor with your shunt resistor value:

```blocks
INA226.init(0.1)
