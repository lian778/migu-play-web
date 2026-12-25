import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  cpuUsage13,
  macInventory13,
  windowsInventory13,
  sensorSnapshot13,
  readMonitor13,
} from './monitor13.mjs'

test('CPU 使用率只看采样间隔，拒绝重置、离线核心与零间隔', () => {
  const core = (user, idle) => ({ times: { user, nice: 0, sys: 0, irq: 0, idle } })
  const a = [core(5, 100), core(10, 10)]
  const b = [core(15, 190), core(30, 90)]
  assert.equal(cpuUsage13(a, b), 15)
  assert.equal(cpuUsage13(b, a), null)
  assert.equal(cpuUsage13(b, b), null)
  assert.equal(cpuUsage13(a, [b[0]]), null)
})
test('macOS 仅返回型号与显示模式，不带设备序列号', () => {
  const data = macInventory13({
    SPDisplaysDataType: [
      {
        sppci_model: 'GPU X',
        spdisplays_ndrvs: [
          {
            _name: 'Studio',
            '_spdisplays_display-serial-number': 'private',
            _spdisplays_pixels: '3200 x 1800',
            _spdisplays_resolution: '1600 x 900 @ 60.00Hz',
          },
        ],
      },
    ],
    SPNVMeDataType: [{ _items: [{ _name: 'SSD', serial_number: 'private' }] }],
  })
  assert.deepEqual(data, { gpu: 'GPU X', displays: ['Studio · 3200 × 1800 · 60 Hz'], storage: ['SSD'] })
})
test('Windows 显示器读数跳过无效刷新率及非活动适配器', () => {
  const data = windowsInventory13({
    storage: ['SSD', 'SSD'],
    gpus: [
      {
        Name: 'GPU A',
        CurrentHorizontalResolution: 2560,
        CurrentVerticalResolution: 1440,
        CurrentRefreshRate: 1,
      },
      {
        Name: 'GPU B',
        CurrentHorizontalResolution: 1920,
        CurrentVerticalResolution: 1080,
        CurrentRefreshRate: 240,
      },
      { Name: 'GPU C', CurrentHorizontalResolution: 0, CurrentVerticalResolution: 0, CurrentRefreshRate: 60 },
    ],
  })
  assert.deepEqual(data.displays, ['GPU A · 2560 × 1440', 'GPU B · 1920 × 1080 · 240 Hz'])
  assert.deepEqual(data.storage, ['SSD'])
})
test('传感器优先选封装温度和 GPU 核心，也保留有效零负载且不混入别的 GPU', () => {
  const sensor = (Parent, SensorType, Name, Value) => ({ Parent, SensorType, Name, Value })
  const cpu = '/amdcpu/0',
    gpu = '/gpu-nvidia/0'
  const result = sensorSnapshot13([
    sensor(cpu, 'Temperature', 'Core 0', 50),
    sensor(cpu, 'Temperature', 'Core (Tctl/Tdie)', 59.83),
    sensor(gpu, 'Temperature', 'GPU Hot Spot', 74),
    sensor(gpu, 'Temperature', 'GPU Core', 63),
    sensor('/gpu-intel/1', 'Load', 'GPU Core', 95),
    sensor(gpu, 'Load', 'GPU Core', 0),
    sensor(gpu, 'Temperature', 'unavailable', null),
    sensor(gpu, 'Power', 'Package', NaN),
    sensor(gpu, 'Load', 'GPU Memory', 110),
    sensor('/hdd/0', 'Temperature', 'Disk', 62),
  ])
  assert.equal(result.cpuTemp, 59.8)
  assert.equal(result.gpuTemp, 63)
  assert.equal(result.gpu, 0)
  assert.equal(result.sensors.length, 6)
  const missing = sensorSnapshot13(null)
  assert.equal(missing.gpu, null)
  assert.equal(missing.gpuTemp, null)
  assert.equal(missing.cpuTemp, null)
})
test('本机快照按需采集，并发与短间隔复用同一份结果', async () => {
  const [a, b] = await Promise.all([readMonitor13(), readMonitor13()])
  assert.equal(a, b)
  assert.equal(a, await readMonitor13())
  assert.ok(a.machine.memoryGB > 0)
  assert.ok(Array.isArray(a.machine.displays))
  assert.ok(a.cpu === null || (a.cpu >= 0 && a.cpu <= 100))
  assert.ok(a.memory >= 0 && a.memory <= 100)
  if (process.platform !== 'win32') assert.equal(a.cpuTemp, null)
})
