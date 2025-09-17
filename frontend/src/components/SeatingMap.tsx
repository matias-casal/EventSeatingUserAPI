import { useEffect, useRef, useState, KeyboardEvent } from 'react'
import { Venue, Seat, SeatStatus } from '../types/venue'
import './SeatingMap.css'

interface SeatingMapProps {
  venue: Venue
  selectedSeats: string[]
  onSeatClick: (seatId: string, sectionId: string, rowIndex: number, priceTier: number) => void
  focusedSeat: string | null
  onFocusChange: (seatId: string | null) => void
  priceTiers: Record<number, number>
}

const SeatingMap = ({
  venue,
  selectedSeats,
  onSeatClick,
  focusedSeat,
  onFocusChange,
  priceTiers,
}: SeatingMapProps) => {
  const svgRef = useRef<SVGSVGElement>(null)
  const [currentFocus, setCurrentFocus] = useState<{ section: number; row: number; seat: number }>({
    section: 0,
    row: 0,
    seat: 0,
  })

  const getSeatColor = (status: SeatStatus, isSelected: boolean, priceTier: number) => {
    if (isSelected) return '#3b82f6'
    switch (status) {
      case 'available':
        return priceTier === 1 ? '#10b981' : priceTier === 2 ? '#34d399' : '#86efac'
      case 'reserved':
        return '#fbbf24'
      case 'sold':
        return '#ef4444'
      case 'held':
        return '#9ca3af'
      default:
        return '#e5e7eb'
    }
  }

  const handleKeyNavigation = (e: KeyboardEvent<SVGSVGElement>) => {
    const sections = venue.sections
    const currentSection = sections[currentFocus.section]
    const currentRow = currentSection?.rows[currentFocus.row]
    const currentSeat = currentRow?.seats[currentFocus.seat]

    let newFocus = { ...currentFocus }

    switch (e.key) {
      case 'ArrowRight':
        if (currentFocus.seat < (currentRow?.seats.length || 0) - 1) {
          newFocus.seat++
        } else if (currentFocus.row < (currentSection?.rows.length || 0) - 1) {
          newFocus.row++
          newFocus.seat = 0
        }
        break

      case 'ArrowLeft':
        if (currentFocus.seat > 0) {
          newFocus.seat--
        } else if (currentFocus.row > 0) {
          newFocus.row--
          const prevRow = currentSection?.rows[newFocus.row]
          newFocus.seat = (prevRow?.seats.length || 1) - 1
        }
        break

      case 'ArrowDown':
        if (currentFocus.row < (currentSection?.rows.length || 0) - 1) {
          newFocus.row++
        } else if (currentFocus.section < sections.length - 1) {
          newFocus.section++
          newFocus.row = 0
          newFocus.seat = 0
        }
        break

      case 'ArrowUp':
        if (currentFocus.row > 0) {
          newFocus.row--
        } else if (currentFocus.section > 0) {
          newFocus.section--
          const prevSection = sections[newFocus.section]
          newFocus.row = (prevSection?.rows.length || 1) - 1
        }
        break

      case 'Enter':
      case ' ':
        e.preventDefault()
        if (currentSeat && currentSection) {
          onSeatClick(currentSeat.id, currentSection.id, currentRow.index, currentSeat.priceTier)
        }
        return
    }

    if (
      newFocus.section !== currentFocus.section ||
      newFocus.row !== currentFocus.row ||
      newFocus.seat !== currentFocus.seat
    ) {
      e.preventDefault()
      setCurrentFocus(newFocus)
      const targetSection = sections[newFocus.section]
      const targetRow = targetSection?.rows[newFocus.row]
      const targetSeat = targetRow?.seats[newFocus.seat]
      if (targetSeat) {
        onFocusChange(targetSeat.id)
        const element = document.getElementById(`seat-${targetSeat.id}`)
        element?.focus()
      }
    }
  }

  const renderSeat = (seat: Seat, sectionId: string, rowIndex: number) => {
    const isSelected = selectedSeats.includes(seat.id)
    const isFocused = focusedSeat === seat.id
    const isClickable = seat.status === 'available' || isSelected

    return (
      <g key={seat.id} className="seat-group">
        <rect
          id={`seat-${seat.id}`}
          x={seat.x - 12}
          y={seat.y - 12}
          width={24}
          height={24}
          rx={4}
          fill={getSeatColor(seat.status, isSelected, seat.priceTier)}
          stroke={isFocused ? '#1f2937' : 'none'}
          strokeWidth={isFocused ? 2 : 0}
          className={`seat ${seat.status} ${isSelected ? 'selected' : ''} ${
            isClickable ? 'clickable' : ''
          }`}
          tabIndex={isClickable ? 0 : -1}
          role="button"
          aria-label={`Seat ${seat.id}, Section ${sectionId}, Row ${rowIndex}, ${
            seat.status === 'available' ? 'Available' : seat.status
          }, Price $${priceTiers[seat.priceTier] || 0}${isSelected ? ', Selected' : ''}`}
          aria-pressed={isSelected}
          onClick={() => isClickable && onSeatClick(seat.id, sectionId, rowIndex, seat.priceTier)}
          onFocus={() => onFocusChange(seat.id)}
          onBlur={() => onFocusChange(null)}
        />
        <text
          x={seat.x}
          y={seat.y + 1}
          textAnchor="middle"
          fontSize="10"
          fill="white"
          pointerEvents="none"
          className="seat-label"
        >
          {seat.col}
        </text>
      </g>
    )
  }

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${venue.map.width} ${venue.map.height}`}
      className="seating-map"
      onKeyDown={handleKeyNavigation}
      tabIndex={0}
      role="application"
      aria-label="Interactive seating map. Use arrow keys to navigate and Enter to select seats."
    >
      <rect width={venue.map.width} height={venue.map.height} fill="#f9fafb" />

      {venue.sections.map((section) => (
        <g
          key={section.id}
          transform={`translate(${section.transform.x}, ${section.transform.y}) scale(${section.transform.scale})`}
        >
          <text
            x={section.rows[0]?.seats[0]?.x || 0}
            y={(section.rows[0]?.seats[0]?.y || 40) - 20}
            fontSize="14"
            fontWeight="bold"
            fill="#374151"
            className="section-label"
          >
            {section.label}
          </text>

          {section.rows.map((row) => (
            <g key={`${section.id}-${row.index}`}>
              <text
                x={(row.seats[0]?.x || 0) - 30}
                y={(row.seats[0]?.y || 0) + 5}
                fontSize="12"
                fill="#6b7280"
                className="row-label"
              >
                {row.index}
              </text>
              {row.seats.map((seat) => renderSeat(seat, section.id, row.index))}
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}