import { createBrowserRouter } from 'react-router';
import { Dashboard } from '../pages/Dashboard/Dashboard';
import { NotFound } from '../pages/NotFound/NotFound';
import { Layout } from './Layout';

export const routes = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
