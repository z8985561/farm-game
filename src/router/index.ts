import { createRouter, createWebHashHistory } from 'vue-router'
import FarmView from '../views/FarmView.vue'
import ShopView from '../views/ShopView.vue'
import NurseryView from '../views/NurseryView.vue'
import TaskView from '../views/TaskView.vue'
import SignInView from '../views/SignInView.vue'
import SettingsView from '../views/SettingsView.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/farm' },
    { path: '/farm', name: 'farm', component: FarmView },
    { path: '/shop', name: 'shop', component: ShopView },
    { path: '/nursery', name: 'nursery', component: NurseryView },
    { path: '/task', name: 'task', component: TaskView },
    { path: '/signin', name: 'signin', component: SignInView },
    { path: '/settings', name: 'settings', component: SettingsView },
  ],
})

export default router
