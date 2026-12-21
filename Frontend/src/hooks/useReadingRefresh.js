import { useEffect, useState } from 'react'

export function useReadingRefresh() {
  const [refresh, setRefresh] = useState(0)
  const [editing, setEditing] = useState(false)
  const [notice, setNotice] = useState('')

  function reload() {
    setRefresh(current => current + 1)
  }

  useEffect(() => {
    window.addEventListener('focus', reload)
    return () => window.removeEventListener('focus', reload)
  }, [])

  // Pages pause list updates during editing and fetch again when the dialog closes.
  function onEditorChange(open, message = '') {
    setEditing(open)
    setNotice(message)
  }

  return { refresh, reload, editing, onEditorChange, notice }
}
