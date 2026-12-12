import { useCallback, useEffect, useMemo, useState } from 'react'
import { BUILT_IN_CARDS } from './data/cards'
import { playableCards, type CardEdits } from './game/cardEdits'
import { gameReducer } from './game/engine'
import type { GameAction, GameState } from './game/types'
import {
  loadCardEdits,
  loadGame,
  loadPrefs,
  loadSetup,
  saveCardEdits,
  saveGame,
  savePrefs,
  saveSetup,
  type Prefs,
} from './lib/storage'
import { startGame, type SetupConfig } from './setup'
import { CardsScreen } from './screens/CardsScreen'
import { GameScreen } from './screens/GameScreen'
import { HomeScreen } from './screens/HomeScreen'
import { OwnCardsScreen } from './screens/OwnCardsScreen'
import { RulesScreen } from './screens/RulesScreen'
import { SetupScreen } from './screens/SetupScreen'

type Screen = 'home' | 'rules' | 'cards' | 'setup' | 'ownCards' | 'game'

export default function App() {
  const [game, setGame] = useState<GameState | null>(loadGame)
  const [setup, setSetup] = useState<SetupConfig>(loadSetup)
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs)
  const [cardEdits, setCardEdits] = useState<CardEdits>(loadCardEdits)
  const [screen, setScreen] = useState<Screen>('home')
  const [cardsBack, setCardsBack] = useState<Screen>('home')

  useEffect(() => saveGame(game), [game])
  useEffect(() => saveSetup(setup), [setup])
  useEffect(() => savePrefs(prefs), [prefs])
  useEffect(() => saveCardEdits(cardEdits), [cardEdits])

  const pool = useMemo(() => playableCards(BUILT_IN_CARDS, cardEdits), [cardEdits])
  const customIds = useMemo(() => new Set(cardEdits.custom.map((c) => c.id)), [cardEdits])

  const dispatch = useCallback((action: GameAction) => {
    setGame((current) => (current === null ? current : gameReducer(current, action)))
  }, [])

  const begin = (ownTexts: string[]) => {
    setGame(startGame(setup, ownTexts, pool, customIds))
    setScreen('game')
  }

  /** Same teams and settings again; asks for own cards first if the setup uses them. */
  const playAgain = () => {
    if (setup.ownCardsPerPlayer > 0) setScreen('ownCards')
    else begin([])
  }

  const goHome = () => setScreen('home')
  const unfinished = game !== null && game.phase !== 'gameEnd'

  switch (screen) {
    case 'rules':
      return <RulesScreen onBack={goHome} />
    case 'cards':
      return <CardsScreen edits={cardEdits} onChange={setCardEdits} onBack={() => setScreen(cardsBack)} />
    case 'setup':
      return (
        <SetupScreen
          config={setup}
          onChange={setSetup}
          pool={pool}
          customCount={customIds.size}
          prefs={prefs}
          onPrefsChange={setPrefs}
          onBack={goHome}
          onEditCards={() => {
            setCardsBack('setup')
            setScreen('cards')
          }}
          onNext={() => (setup.ownCardsPerPlayer > 0 ? setScreen('ownCards') : begin([]))}
        />
      )
    case 'ownCards':
      return <OwnCardsScreen config={setup} onBack={() => setScreen('setup')} onDone={begin} />
    case 'game':
      if (game !== null) {
        return (
          <GameScreen
            game={game}
            dispatch={dispatch}
            prefs={prefs}
            onPrefsChange={setPrefs}
            onHome={goHome}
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
      }
      break
    case 'home':
      break
  }

  return (
    <HomeScreen
      canContinue={unfinished}
      cardCount={pool.length}
      onContinue={() => setScreen('game')}
      onNew={() => setScreen('setup')}
      onCards={() => {
        setCardsBack('home')
        setScreen('cards')
      }}
      onRules={() => setScreen('rules')}
    />
  )
}
