import { useCallback, useEffect, useState } from 'react'
import { gameReducer } from './game/engine'
import type { GameAction, GameState } from './game/types'
import { loadGame, loadPrefs, loadSetup, saveGame, savePrefs, saveSetup, type Prefs } from './lib/storage'
import { startGame, type SetupConfig } from './setup'
import { GameScreen } from './screens/GameScreen'
import { HomeScreen } from './screens/HomeScreen'
import { OwnCardsScreen } from './screens/OwnCardsScreen'
import { RulesScreen } from './screens/RulesScreen'
import { SetupScreen } from './screens/SetupScreen'

type Screen = 'home' | 'rules' | 'setup' | 'ownCards' | 'game'

export default function App() {
  const [game, setGame] = useState<GameState | null>(loadGame)
  const [setup, setSetup] = useState<SetupConfig>(loadSetup)
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs)
  const [screen, setScreen] = useState<Screen>('home')

  useEffect(() => saveGame(game), [game])
  useEffect(() => saveSetup(setup), [setup])
  useEffect(() => savePrefs(prefs), [prefs])

  const dispatch = useCallback((action: GameAction) => {
    setGame((current) => (current === null ? current : gameReducer(current, action)))
  }, [])

  const begin = (ownTexts: string[]) => {
    setGame(startGame(setup, ownTexts))
    setScreen('game')
  }

  /** Same teams and settings again; asks for own cards first if the setup uses them. */
  const playAgain = () => {
    if (setup.ownCardsPerPlayer > 0) setScreen('ownCards')
    else begin([])
  }

  const unfinished = game !== null && game.phase !== 'gameEnd'

  switch (screen) {
    case 'rules':
      return <RulesScreen onBack={() => setScreen('home')} />
    case 'setup':
      return (
        <SetupScreen
          config={setup}
          onChange={setSetup}
          prefs={prefs}
          onPrefsChange={setPrefs}
          onBack={() => setScreen('home')}
          onNext={() => (setup.ownCardsPerPlayer > 0 ? setScreen('ownCards') : begin([]))}
        />
      )
    case 'ownCards':
      return <OwnCardsScreen config={setup} onBack={() => setScreen('setup')} onDone={begin} />
    case 'game':
      if (game === null) return <HomeScreen canContinue={false} onContinue={() => {}} onNew={() => setScreen('setup')} onRules={() => setScreen('rules')} />
      return (
        <GameScreen
          game={game}
          dispatch={dispatch}
          prefs={prefs}
          onPrefsChange={setPrefs}
          onHome={() => setScreen('home')}
          onQuit={() => {
            setGame(null)
            setScreen('home')
          }}
          onPlayAgain={playAgain}
          onChangeSetup={() => {
            setGame(null)
            setScreen('setup')
          }}
        />
      )
    case 'home':
      return (
        <HomeScreen
          canContinue={unfinished}
          onContinue={() => setScreen('game')}
          onNew={() => setScreen('setup')}
          onRules={() => setScreen('rules')}
        />
      )
  }
}
