export const Btn = ({ type = 'submit', value = 'Submit', loading = false, disabled = false, loadingText = 'Submitting...', onClick}) => {
  const isDisabled = loading || disabled

  return (
    <button type={type} className="btn" disabled={isDisabled} onClick={onClick}>
      {loading ? (
        <>
          <span></span>
          {loadingText}
        </>
      ) : (
        value
      )}
    </button>
  )
}