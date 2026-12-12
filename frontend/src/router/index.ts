import { createRouter, createWebHashHistory } from 'vue-router';
import HomeView from '@/views/HomeView.vue';
import ChatView from '@/views/ChatView.vue';
import PersonalMealsView from '@/views/PersonalMealsView.vue';
import PublicMealsView from '@/views/PublicMealsView.vue';
import TracesView from '@/views/TracesView.vue';
import EvaluationsView from '@/views/EvaluationsView.vue';

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/diet' },
    { path: '/diet', name: 'home', component: HomeView, meta: { title: '首页' } },
    { path: '/diet/chat', name: 'chat', component: ChatView, meta: { title: '聊天推荐' } },
    {
      path: '/diet/meals/personal',
      name: 'personal-meals',
      component: PersonalMealsView,
      meta: { title: '个人餐食' },
    },
    {
      path: '/diet/meals/public',
      name: 'public-meals',
      component: PublicMealsView,
      meta: { title: '公共餐食' },
    },
    { path: '/admin/traces', name: 'traces', component: TracesView, meta: { title: 'Trace 调试' } },
    {
      path: '/admin/evaluations',
      name: 'evaluations',
      component: EvaluationsView,
      meta: { title: '评估报告' },
    },
    { path: '/:pathMatch(.*)*', redirect: '/diet' },
  ],
  scrollBehavior() {
    return { top: 0 };
  },
});

export default router;
