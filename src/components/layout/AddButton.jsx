import { Plus } from 'lucide-react'
import Button from '../ui/Button'

/** Header button. Phones show just "Add"; the page title says what. */
export default function AddButton({ what, onClick }) {
  return (
    <Button onClick={onClick} className='h-10 max-md:h-11'>
      <Plus className='h-4 w-4' aria-hidden />
      <span>
        Add<span className='max-sm:sr-only'> {what}</span>
      </span>
    </Button>
  )
}
