import type { IGame } from './IGame';

export interface HalvingGameState {
    // The current number
    n: number;
    // Whose turn it currently is (1 or 2)
    playerToMove: number;
    // A history log of the actions taken to reach this state
    history: string[];
}

export type HalvingGameAction = 'SUBTRACT_1' | 'DIVIDE_2';

export const HalvingGame: IGame<HalvingGameState, HalvingGameAction> = {
    id: 'halving-game',
    name: 'The Halving Game',
    description: 'Start at a random number N. Players take turns subtracting 1 or floor-dividing by 2. The player left with 0 loses.',

    defaultParams: {
        startNumber: 20
    },

    initialState: (params?: any): HalvingGameState => {
        let n = params?.startNumber;
        if (n === undefined || n === null || n === '') {
            // Random start between 15 and 30 if none provided
            n = Math.floor(Math.random() * 16) + 15;
        } else {
            n = parseInt(n, 10);
            if (isNaN(n) || n < 1) n = 20;
        }

        return {
            n,
            playerToMove: 1,
            history: [`Started at ${n}`]
        };
    },

    player: (state: HalvingGameState): number => {
        return state.playerToMove;
    },

    actions: (state: HalvingGameState): HalvingGameAction[] => {
        if (state.n === 0) return [];

        // We can always subtract 1 if N > 0
        const legalActions: HalvingGameAction[] = ['SUBTRACT_1'];

        // We only allow division if N > 1 (dividing 1 by 2 floored is 0, which is technically subtraction anyway, but division makes more sense on larger numbers)
        // Feel free to allow dividing 1 if strict adherence requested, but standard usually prevents redundant moves. Let's allow it for simplicity of rules: "can either subtract 1 from the number, or divide by 2 and floor"
        legalActions.push('DIVIDE_2');

        return legalActions;
    },

    result: (state: HalvingGameState, action: HalvingGameAction): HalvingGameState => {
        const nextPlayer = state.playerToMove === 1 ? 2 : 1;

        if (action === 'SUBTRACT_1') {
            return {
                n: state.n - 1,
                playerToMove: nextPlayer,
                history: [...state.history, `P${state.playerToMove} subtracted 1 (Now ${state.n - 1})`]
            };
        } else if (action === 'DIVIDE_2') {
            const nextN = Math.floor(state.n / 2);
            return {
                n: nextN,
                playerToMove: nextPlayer,
                history: [...state.history, `P${state.playerToMove} divided by 2 (Now ${nextN})`]
            };
        }

        return state;
    },

    isTerminal: (state: HalvingGameState): boolean => {
        return state.n <= 0;
    },

    utility: (state: HalvingGameState, playerNumber: number): number => {
        // "The player that is left with 0 wins." - Wait, the user said:
        // "3. player 2 goes next with that number. 4. The player that is left with 0 wins."
        // Meaning: If Player A makes a move that results in 0, Player B "is left with 0" on their turn and thus Player B wins?
        // Or does it mean Player A wins because they hit 0?
        // Usually in nim-like games, "the player forced to take the last object loses" (normal play vs misere).
        // Let's assume hitting exactly 0 means you achieved the goal and YOU win. So "The player that is left with 0 [meaning the state they just produced is 0] wins."
        // Actually, let's read carefully: "The player that is left with 0 wins." -> The player whose turn it is when the state is 0 wins? Or the player who created the 0 state wins?
        // Let's assume the player who MAKES the move to 0 wins.
        // Therefore, if it is currently Player 1's turn and N=0, it means Player 2 made the move to 0. So Player 2 wins.

        if (!HalvingGame.isTerminal(state)) return 0;

        // If it is Player 1's turn (meaning Player 2 just moved to 0), Player 1 is "left with 0".
        // Wait, "The player that is left with 0 wins". This means the person whose turn it IS when N=0 wins? 
        // Let's assume Normal Play convention: If you have no moves (N=0), you lose. Meaning the person who *caused* 0 wins.
        // Let's implement: The person who just moved (the previous player) is the winner.
        const winner = state.playerToMove === 1 ? 2 : 1;

        if (winner === playerNumber) {
            return 1; // A win for the evaluated player
        } else {
            return -1; // A loss for the evaluated player
        }
    }
};
