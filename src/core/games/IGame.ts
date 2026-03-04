export interface IGame<S, A> {
    id: string;
    name: string;
    description: string;
    defaultParams: any;

    /** The initial state, which specifies how the game is set up at the start. */
    initialState: (params?: any) => S;

    /** The player whose turn it is to move in state s. (1 for Maximizer/Player 1, 2 for Minimizer/Player 2) */
    player: (state: S) => number;

    /** The set of legal moves in state s. */
    actions: (state: S) => A[];

    /** The transition model, which defines the state resulting from taking action a in state s. */
    result: (state: S, action: A) => S;

    /** A terminal test, which is true when the game is over and false otherwise. */
    isTerminal: (state: S) => boolean;

    /** A utility function (payoff), which defines the final numeric value for a player when the game ends in terminal state s. */
    utility: (state: S, playerNumber: number) => number;
}
