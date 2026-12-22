export const InputBox = ({ type, id, name, label, value, onChange, required = false, placeholder = "" }) => {
  return (
    <div className="inputBox">
      {label && <label htmlFor={id}>{label}</label>}
      <input type={type} id={id} name={name} value={value} onChange={onChange} required={required} placeholder={placeholder}/>
    </div>
  )
}