import { createRouter, createWebHistory } from 'vue-router'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import Shopping from '../views/Shopping.vue' // ✅ 引入全新的商城主页
import AddGoods from '../views/AddGoods.vue' // 🚀 彻底改为 AddGoods，不再用 AddPost
import AdminConsole from '../views/admin/NormalAdmin.vue'

const routes = [
  { path: '/login', component: Login },
  { path: '/register', component: Register },
  { path: '/shopping', component: Shopping },       // ✅ 路由名改为 shopping
  { path: '/', redirect: '/shopping' },             // ✅ 默认跳转到商城主页
  
  // ================= 核心：商品相关路由升级 =================
  { 
    path: '/goods/publish', 
    name: 'AddGoods',
    component: AddGoods // 🚀 绑定新组件
  },
  {
    path: '/goods/:id',
    name: 'GoodsDetail',
    component: () => import('@/views/GoodsDetail.vue') // 🚀 指向新的商品详情页
  },
  {
    path: '/goods/edit/:id',
    name: 'EditGoods',
    component: () => import('@/views/EditGoods.vue') // 🚀 指向新的编辑页
  },

  // ================= 新增：订单相关路由 =================
  {
    path: '/order',
    name: 'OrderList',
    component: () => import('@/views/OrderList.vue'), // 🚀 指向你的订单列表页
    meta: { requiresAuth: true } // 只有登录用户才能访问
  },

  {
    path: '/customer-service',
    name: 'CustomerServiceCases',
    component: () => import('@/views/CustomerServiceCases.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/support',
    name: 'CustomerSupport',
    component: () => import('@/views/CustomerSupport.vue')
  },
  {
    path: '/admin/customer-service',
    name: 'AdminCustomerService',
    component: () => import('@/views/AdminCustomerService.vue'),
    meta: { requiresAuth: true, role: 'admin' }
  },

  // ================= 用户与后台路由 (保持不变) =================
  {
    path: '/admin',
    name: 'AdminConsole',
    component: AdminConsole,
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/nadmin',
    redirect: '/admin'
  },
  {
    path: '/profile',
    component: () => import('@/views/UserProfile.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/favorites',
    name: 'MyFavorites',
    component: () => import('@/views/MyFavorites.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/user/:id',
    name: 'UserPublic',
    component: () => import('@/views/UserPublic.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

import { useUserStore } from '@/store/user'

router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  
  // 登录拦截逻辑
  if (to.meta.requiresAuth) {
    if (!userStore.token) {
      return next('/login')
    }
    // 权限拦截逻辑
    if (to.meta.role === 'admin' && !userStore.isAdmin) {
      return next('/shopping')
    }
  }
  next()
})

export default router