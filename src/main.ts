import { createApp } from 'vue'
import './styles/main.css'
import App from './App.vue'
import { detectLocalFonts } from './core/fonts'

// 无需权限的字形探测，先把能用上的本机字体填进字体下拉
detectLocalFonts()

createApp(App).mount('#app')
