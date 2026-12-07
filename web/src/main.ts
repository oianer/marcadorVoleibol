import './styles/fonts.css';
import { APP_NAME } from './domain/app-info';

const root = document.querySelector<HTMLDivElement>('#app');
if (root) {
  const title = document.createElement('h1');
  title.textContent = APP_NAME;
  root.append(title);
}
