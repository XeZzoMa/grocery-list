import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import './App.css'

const FAMILY_ID = import.meta.env.VITE_FAMILY_ID

function App() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [items, setItems] = useState([])
  const [newItemName, setNewItemName] = useState('')
  const [newItemQuantity, setNewItemQuantity] = useState('')
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => {
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (session) {
      loadItems()
    }
  }, [session])

  async function signUp() {
    setMessage('')

    const { error } = await supabase.auth.signUp({
      email,
      password,
    })

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Account created. You can now log in.')
    }
  }

  async function signIn() {
    setMessage('')

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setMessage(error.message)
    }
  }

  async function signOut() {
    await supabase.auth.signOut()
    setItems([])
  }

  async function loadItems() {
    const { data, error } = await supabase
      .from('grocery_items')
      .select('*')
      .eq('family_id', FAMILY_ID)
      .order('checked', { ascending: true })
      .order('created_at', { ascending: true })

    if (error) {
      setMessage(error.message)
    } else {
      setItems(data)
    }
  }

  async function addItem(event) {
    event.preventDefault()

    if (!newItemName.trim()) {
      return
    }

    const { error } = await supabase
      .from('grocery_items')
      .insert({
        family_id: FAMILY_ID,
        name: newItemName.trim(),
        quantity: newItemQuantity.trim(),
        checked: false,
        created_by: session.user.id,
      })

    if (error) {
      setMessage(error.message)
    } else {
      setNewItemName('')
      setNewItemQuantity('')
      await loadItems()
    }
  }

  async function toggleItem(item) {
    const { error } = await supabase
      .from('grocery_items')
      .update({ checked: !item.checked })
      .eq('id', item.id)

    if (error) {
      setMessage(error.message)
    } else {
      await loadItems()
    }
  }

  async function deleteItem(id) {
    const { error } = await supabase
      .from('grocery_items')
      .delete()
      .eq('id', id)

    if (error) {
      setMessage(error.message)
    } else {
      await loadItems()
    }
  }

  async function deleteCheckedItems() {
    const { error } = await supabase
      .from('grocery_items')
      .delete()
      .eq('family_id', FAMILY_ID)
      .eq('checked', true)

    if (error) {
      setMessage(error.message)
    } else {
      await loadItems()
    }
  }

  const checkedItemsCount = items.filter((item) => item.checked).length

  if (loading) {
    return <div className="page">Loading...</div>
  }

  if (!session) {
    return (
      <div className="page">
        <div className="card">
          <h1>Grocery List</h1>
          <p>Log in or create an account.</p>

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          <button onClick={signIn}>Log in</button>
          <button className="secondary" onClick={signUp}>Create account</button>

          {message && <p className="message">{message}</p>}
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="card">
        <div className="header">
          <div>
            <h1>Grocery List</h1>
            <p>{session.user.email}</p>
          </div>
          <button className="small" onClick={signOut}>Log out</button>
        </div>

        <form onSubmit={addItem} className="add-form">
          <input
            type="text"
            placeholder="Item, e.g. Milk"
            value={newItemName}
            onChange={(event) => setNewItemName(event.target.value)}
          />

          <input
            type="text"
            placeholder="Quantity, e.g. 2 bottles"
            value={newItemQuantity}
            onChange={(event) => setNewItemQuantity(event.target.value)}
          />

          <button type="submit">Add</button>
        </form>

        {message && <p className="message">{message}</p>}

        <div className="list">
          {items.length === 0 && <p>No items yet.</p>}

          {checkedItemsCount > 0 && (
            <button className="clear-checked" onClick={deleteCheckedItems}>
              Delete checked items
            </button>
          )}

          {items.map((item) => (
            <div key={item.id} className={`item ${item.checked ? 'checked' : ''}`}>
              <label>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => toggleItem(item)}
                />

                <span>
                  <strong>{item.name}</strong>
                  {item.quantity && <small>{item.quantity}</small>}
                </span>
              </label>

              <button className="delete" onClick={() => deleteItem(item.id)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default App
