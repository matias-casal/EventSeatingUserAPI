import { SelectedSeat } from '../types/venue'
import './SelectionSummary.css'

interface SelectionSummaryProps {
  selectedSeats: SelectedSeat[]
  onClearSelection: () => void
}

const SelectionSummary = ({ selectedSeats, onClearSelection }: SelectionSummaryProps) => {
  const subtotal = selectedSeats.reduce((sum, seat) => sum + seat.price, 0)
  const taxes = subtotal * 0.1
  const fees = selectedSeats.length * 5
  const total = subtotal + taxes + fees

  return (
    <div className="selection-summary">
      <h2>Selection Summary</h2>
      
      <div className="selection-info">
        <p className="selection-count">
          {selectedSeats.length} of 8 seats selected
        </p>
        
        {selectedSeats.length === 8 && (
          <p className="max-reached">Maximum selection reached</p>
        )}
      </div>

      {selectedSeats.length > 0 ? (
        <>
          <div className="selected-seats">
            <h3>Selected Seats</h3>
            <ul className="seats-list">
              {selectedSeats.map((seat) => (
                <li key={seat.id} className="seat-item">
                  <div className="seat-details">
                    <span className="seat-id">
                      Section {seat.section}, Row {seat.row}, Seat {seat.col}
                    </span>
                    <span className="seat-price">${seat.price}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="price-breakdown">
            <div className="price-line">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="price-line">
              <span>Taxes (10%)</span>
              <span>${taxes.toFixed(2)}</span>
            </div>
            <div className="price-line">
              <span>Service Fees</span>
              <span>${fees.toFixed(2)}</span>
            </div>
            <div className="price-line total">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>

          <div className="actions">
            <button
              onClick={onClearSelection}
              className="btn btn-secondary"
              aria-label="Clear all selected seats"
            >
              Clear Selection
            </button>
            <button
              className="btn btn-primary"
              aria-label="Proceed to checkout"
              onClick={() => alert('Checkout functionality would go here')}
            >
              Proceed to Checkout
            </button>
          </div>
        </>
      ) : (
        <div className="empty-selection">
          <p>No seats selected yet.</p>
          <p className="hint">Click on available seats to begin.</p>
        </div>
      )}
    </div>
  )
}

export default SelectionSummary