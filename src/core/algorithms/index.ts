import { Algorithms as MinimaxAlgorithms } from './minimax';
import { AlphaBeta } from './alpha-beta';

export const Algorithms = {
    ...MinimaxAlgorithms,
    ...AlphaBeta,
};
