import { createRouter, createWebHistory } from 'vue-router';

import { useAuthStore } from '../stores/auth.js';
import LoginPage from '../components/pages/LoginPage.vue';
import RegisterPage from '../components/pages/RegisterPage.vue';
import HomePage from '../components/pages/HomePage.vue';
import CrewListPage from '../components/pages/CrewListPage.vue';
import CrewDashboardPage from '../components/pages/CrewDashboardPage.vue';
import ProjectsPage from '../components/pages/ProjectsPage.vue';
import ProjectPage from '../components/pages/ProjectPage.vue';
import BoardPage from '../components/pages/BoardPage.vue';
import BacklogPage from '../components/pages/BacklogPage.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: LoginPage, meta: { guestOnly: true } },
    { path: '/register', component: RegisterPage, meta: { guestOnly: true } },
    { path: '/', component: HomePage, meta: { requiresAuth: true } },
    { path: '/crews', component: CrewListPage, meta: { requiresAuth: true } },
    { path: '/crews/:id', component: CrewDashboardPage, meta: { requiresAuth: true } },
    { path: '/crews/:id/projects', component: ProjectsPage, meta: { requiresAuth: true } },
    { path: '/projects/:id', component: ProjectPage, meta: { requiresAuth: true } },
    { path: '/projects/:id/board', component: BoardPage, meta: { requiresAuth: true } },
    { path: '/projects/:id/backlog', component: BacklogPage, meta: { requiresAuth: true } },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  await auth.bootstrap();

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { path: '/login', query: { next: to.fullPath } };
  }
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { path: '/' };
  }
  return true;
});
