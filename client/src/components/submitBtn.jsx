export const SubmitBtn = ({ value = "Submit", loading = false, loadingText = "Submitting..."}) => {
  return (
    <button type="submit" className="submitBtn" disabled={loading}>
      {loading ? (<><span></span>{loadingText}</>) : (value)}
    </button>
  )
}