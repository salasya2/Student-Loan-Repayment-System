export default function Badge({ tone = 'default', children }) {
  const styles = {
    default: 'bg-gray-900 text-white',
    muted: 'bg-gray-100 text-gray-700',
    success: 'bg-green-100 text-green-800',
  }
  return (
    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${styles[tone]}`}>
      {children}
    </span>
  )
}
