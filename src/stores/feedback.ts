import { ref } from 'vue'
import { defineStore } from 'pinia'

export interface FeedbackPin {
  id: string
  lat: number
  lng: number
  content: string
  rating: number
  nickname: string
  city: string
  createdAt: string   // ISO 字符串
}

const STORAGE_KEY = 'elderly_feedback_pins'

function loadFromStorage(): FeedbackPin[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as FeedbackPin[]) : []
  } catch {
    return []
  }
}

function saveToStorage(pins: FeedbackPin[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pins))
  } catch {
    // 忽略存储失败
  }
}

export const useFeedbackStore = defineStore('feedback', () => {
  const pins = ref<FeedbackPin[]>(loadFromStorage())

  function addPin(pin: Omit<FeedbackPin, 'id' | 'createdAt'>) {
    const newPin: FeedbackPin = {
      ...pin,
      id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    }
    pins.value.unshift(newPin)
    saveToStorage(pins.value)
    return newPin
  }

  function removePin(id: string) {
    pins.value = pins.value.filter(p => p.id !== id)
    saveToStorage(pins.value)
  }

  function getPinsByCity(city: string): FeedbackPin[] {
    return pins.value.filter(p => p.city === city)
  }

  return { pins, addPin, removePin, getPinsByCity }
})
