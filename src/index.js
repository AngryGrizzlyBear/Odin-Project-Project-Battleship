import './styles.css';
import GameController from './modules/gameController';
import DOM from './modules/dom';

const game = GameController();
const ui = DOM(game);
ui.init();
