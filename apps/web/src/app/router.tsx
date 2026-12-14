import { createBrowserRouter } from 'react-router';
import { Account } from '../pages/Account/Account';
import { Chapter } from '../pages/Chapter/Chapter';
import { Course } from '../pages/Course/Course';
import { Courses } from '../pages/Courses/Courses';
import { Exam } from '../pages/Exam/Exam';
import { Exercise } from '../pages/Exercise/Exercise';
import { Home } from '../pages/Home/Home';
import { Lesson } from '../pages/Lesson/Lesson';
import { Login } from '../pages/Login/Login';
import { NotFound } from '../pages/NotFound/NotFound';
import { Quiz } from '../pages/Quiz/Quiz';
import { Flash } from '../pages/Flash/Flash';
import { Play } from '../pages/Play/Play';
import { Review } from '../pages/Review/Review';
import { Sheets } from '../pages/Sheets/Sheets';
import { Sheet } from '../pages/Sheet/Sheet';
import { Layout } from './Layout';
import { RequireAuth } from './RequireAuth';

export const routes = [
  { path: '/connexion', element: <Login /> },
  {
    element: (
      <RequireAuth>
        <Layout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Home /> },
      { path: 'cours', element: <Courses /> },
      { path: 'cours/:course', element: <Course /> },
      { path: 'cours/:course/examen', element: <Exam /> },
      { path: 'cours/:course/fiches', element: <Sheets /> },
      { path: 'cours/:course/:chapter', element: <Chapter /> },
      { path: 'cours/:course/:chapter/lecon/:lesson', element: <Lesson /> },
      { path: 'cours/:course/:chapter/exercice/:exercise', element: <Exercise /> },
      { path: 'cours/:course/:chapter/quiz', element: <Quiz /> },
      { path: 'cours/:course/:chapter/fiche', element: <Sheet /> },
      { path: 'revision', element: <Review /> },
      { path: 'flash', element: <Flash /> },
      { path: 'jeu', element: <Play /> },
      { path: 'compte', element: <Account /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
