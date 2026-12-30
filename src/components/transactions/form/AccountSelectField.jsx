import Select from '../../ui/Select'
import { formatAccountOptionLabel } from '../../../utils/accountDisplay'

export default function AccountSelectField({
  label,
  name,
  value,
  accounts,
  error,
  onChange,
}) {
  return (
    <div>
      <Select
        label={label}
        name={name}
        value={value}
        onChange={onChange}
        required
      >
        <option value='' disabled>
          Select account
        </option>
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {formatAccountOptionLabel(account)}
          </option>
        ))}
      </Select>
      {error && <p className='mt-1 text-xs text-error'>{error}</p>}
    </div>
  )
}
