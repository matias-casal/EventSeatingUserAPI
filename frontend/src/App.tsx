import { useState, useEffect } from 'react'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'
import { Venue, SelectedSeat } from './types/venue'
import SeatingMap from './components/SeatingMap'
import SelectionSummary from './components/SelectionSummary'
import './App.css'

const PRICE_TIERS: Record<number, number> = {
  1: 150,
  2: 100,
  3: 75,
}

function App() {
  const [venue, setVenue] = useState<Venue | null>(null)
  const [selectedSeats, setSelectedSeats] = useState<SelectedSeat[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [focusedSeat, setFocusedSeat] = useState<string | null>(null)

  useEffect(() => {
    const loadVenueData = async () => {
      try {
        const response = await fetch('/venue.json')
        if (!response.ok) throw new Error('Failed to load venue data')
        const data = await response.json()
        setVenue(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    }

    loadVenueData()
  }, [])

  useEffect(() => {
    const savedSeats = localStorage.getItem('selectedSeats')
    if (savedSeats) {
      setSelectedSeats(JSON.parse(savedSeats))
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('selectedSeats', JSON.stringify(selectedSeats))
  }, [selectedSeats])

  const handleSeatClick = (
    seatId: string,
    sectionId: string,
    rowIndex: number,
    priceTier: number
  ) => {
    const existingIndex = selectedSeats.findIndex((s) => s.id === seatId)
    
    if (existingIndex >= 0) {
      setSelectedSeats(selectedSeats.filter((s) => s.id !== seatId))
    } else if (selectedSeats.length < 8) {
      const seat = venue?.sections
        .find((s) => s.id === sectionId)
        ?.rows.find((r) => r.index === rowIndex)
        ?.seats.find((s) => s.id === seatId)

      if (seat && seat.status === 'available') {
        const newSeat: SelectedSeat = {
          ...seat,
          section: sectionId,
          row: rowIndex,
          price: PRICE_TIERS[priceTier],
        }
        setSelectedSeats([...selectedSeats, newSeat])
      }
    }
  }

  const clearSelection = () => {
    setSelectedSeats([])
  }

  if (loading) return <div className="loading">Loading venue data...</div>
  if (error) return <div className="error">Error: {error}</div>
  if (!venue) return <div className="error">No venue data available</div>

  return (
    <div className="app">
      <header className="app-header">
        <h1>{venue.name} - Interactive Seating Map</h1>
        <p className="instructions">
          Click or tap seats to select (max 8). Use keyboard arrows to navigate, Enter to select.
        </p>
      </header>

      <main className="app-main">
        <div className="map-container">
          <TransformWrapper
            initialScale={1}
            minScale={0.5}
            maxScale={3}
            centerOnInit
            wheel={{ wheelDisabled: false }}
            panning={{ disabled: false }}
            doubleClick={{ disabled: true }}
          >
            <TransformComponent>
              <SeatingMap
                venue={venue}
                selectedSeats={selectedSeats.map((s) => s.id)}
                onSeatClick={handleSeatClick}
                focusedSeat={focusedSeat}
                onFocusChange={setFocusedSeat}
                priceTiers={PRICE_TIERS}
              />
            </TransformComponent>
          </TransformWrapper>

          <div className="legend">
            <h3>Legend</h3>
            <div className="legend-items">
              <div className="legend-item">
                <span className="seat-icon available"></span>Available
              </div>
              <div className="legend-item">
                <span className="seat-icon selected"></span>Selected
              </div>
              <div className="legend-item">
                <span className="seat-icon reserved"></span>Reserved
              </div>
              <div className="legend-item">
                <span className="seat-icon sold"></span>Sold
              </div>
              <div className="legend-item">
                <span className="seat-icon held"></span>Held
              </div>
            </div>
          </div>
        </div>

        <SelectionSummary
          selectedSeats={selectedSeats}
          onClearSelection={clearSelection}
        />
      </main>
    </div>
  )
}