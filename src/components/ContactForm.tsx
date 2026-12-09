'use client'

import { useRef, useState } from 'react'
import { TextField, Button, Box } from '@mui/material'
import { useTranslations } from 'next-intl'
import BookingButton from './BookingButton'
import { trackContactForm, trackEmailClick } from '@/lib/analytics'

type Status = 'idle' | 'sending' | 'success' | 'error'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const ContactForm = () => {
  const t = useTranslations('Contact')
  const form = useRef<HTMLFormElement>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [notice, setNotice] = useState<string | null>(null)

  const sendEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    const el = form.current
    if (!el) return

    const data = new FormData(el)
    const name = String(data.get('from_name') || '').trim()
    const email = String(data.get('from_email') || '').trim()
    const message = String(data.get('message') || '').trim()

    if (!name) {
      setStatus('idle')
      setNotice(t('invalidName'))
      return
    }
    if (!EMAIL_RE.test(email)) {
      setStatus('idle')
      setNotice(t('invalidEmail'))
      return
    }
    if (!message) {
      setStatus('idle')
      setNotice(t('invalidMessage'))
      return
    }

    setStatus('sending')
    setNotice(null)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          message,
          website: String(data.get('website') || ''),
        }),
      })
      if (!res.ok) {
        const payload = await res.json().catch(() => null)
        const code = payload && typeof payload.error === 'string' ? payload.error : ''
        const notices: Record<string, string> = {
          invalid_name: t('invalidName'),
          invalid_email: t('invalidEmail'),
          invalid_message: t('invalidMessage'),
          rate_limited: t('rateLimited'),
        }
        if (notices[code]) {
          setStatus('idle')
          setNotice(notices[code])
          return
        }
        throw new Error(`Contact request failed: ${res.status}`)
      }
      setStatus('success')
      setNotice(null)
      trackContactForm('success')
      el.reset()
    } catch {
      setStatus('error')
      setNotice(null)
      trackContactForm('error')
    }
  }

  return (
    <section id="contact" className="section">
      <div className="section__inner">
        <div className="section__header text-center" style={{ textAlign: 'center' }}>
          <h2 className="section__title">{t('title')}</h2>
          <p className="section__subtitle">{t('subtitle')}</p>
        </div>
        <div className="contact-booking">
          <BookingButton />
          <div className="contact-booking__divider" style={{ marginTop: '15px'}}>
            <span>{t('orSendMessage')}</span>
          </div>
        </div>
        <Box
          component="form"
          ref={form}
          onSubmit={sendEmail}
          className="contact-form"
          sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
        >
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
          />
          <TextField
            label={t('name')}
            name="from_name"
            required
            fullWidth
            disabled={status === 'sending'}
            sx={{
              '& .MuiOutlinedInput-root': { background: '#1a1a1a', borderRadius: '8px' },
              '& .MuiOutlinedInput-notchedOutline': { borderColor: '#2a2a2a !important' },
              '& .Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#64ffda !important', borderWidth: '1px !important' },
              '& .MuiInputLabel-root': { color: '#9a9a9a !important' },
              '& .MuiInputLabel-root.Mui-focused': { color: '#64ffda !important' },
              '& .MuiInputBase-input': { color: '#fafafa !important' },
              '& .MuiInputBase-input:-webkit-autofill': { WebkitBoxShadow: '0 0 0 100px #1a1a1a inset', WebkitTextFillColor: '#fafafa' },
            }}
          />
          <TextField
            label={t('email')}
            name="from_email"
            type="email"
            required
            fullWidth
            disabled={status === 'sending'}
            sx={{
              '& .MuiOutlinedInput-root': { background: '#1a1a1a', borderRadius: '8px' },
              '& .MuiOutlinedInput-notchedOutline': { borderColor: '#2a2a2a !important' },
              '& .Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#64ffda !important', borderWidth: '1px !important' },
              '& .MuiInputLabel-root': { color: '#9a9a9a !important' },
              '& .MuiInputLabel-root.Mui-focused': { color: '#64ffda !important' },
              '& .MuiInputBase-input': { color: '#fafafa !important' },
              '& .MuiInputBase-input:-webkit-autofill': { WebkitBoxShadow: '0 0 0 100px #1a1a1a inset', WebkitTextFillColor: '#fafafa' },
            }}
          />
          <TextField
            label={t('message')}
            name="message"
            multiline
            rows={4}
            required
            fullWidth
            disabled={status === 'sending'}
            sx={{
              '& .MuiOutlinedInput-root': { background: '#1a1a1a', borderRadius: '8px' },
              '& .MuiOutlinedInput-notchedOutline': { borderColor: '#2a2a2a !important' },
              '& .Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#64ffda !important', borderWidth: '1px !important' },
              '& .MuiInputLabel-root': { color: '#9a9a9a !important' },
              '& .MuiInputLabel-root.Mui-focused': { color: '#64ffda !important' },
              '& .MuiInputBase-input': { color: '#fafafa !important' },
            }}
          />
          <Button
            variant="contained"
            type="submit"
            disabled={status === 'sending'}
            sx={{
              bgcolor: '#64ffda',
              color: '#0a0a0a',
              fontWeight: 600,
              padding: '12px 24px',
              borderRadius: '8px',
              fontSize: '14px',
              textTransform: 'none',
              '&:hover': { bgcolor: '#45e0be' },
              '&.Mui-disabled': { bgcolor: '#2a2a2a', color: '#8a8a8a' },
            }}
          >
            {status === 'sending' ? t('sending') : t('send')}
          </Button>
          {notice && status !== 'sending' && (
            <Box
              role="status"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                p: 2,
                borderRadius: '8px',
                border: '1px solid',
                borderColor: '#f5c451',
                bgcolor: 'rgba(245,196,81,0.08)',
                color: '#f5c451',
                fontSize: '14px',
                fontWeight: 500,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <circle cx="9" cy="9" r="8" stroke="#f5c451" strokeWidth="1.5" />
                <path d="M9 8v4" stroke="#f5c451" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="9" cy="5.5" r="0.9" fill="#f5c451" />
              </svg>
              {notice}
            </Box>
          )}
          {status === 'success' && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                p: 2,
                borderRadius: '8px',
                border: '1px solid',
                borderColor: '#64ffda',
                bgcolor: 'rgba(100,255,218,0.06)',
                color: '#64ffda',
                fontSize: '14px',
                fontWeight: 500,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <circle cx="9" cy="9" r="8" stroke="#64ffda" strokeWidth="1.5" />
                <path d="M5.5 9l2.5 2.5 4.5-5" stroke="#64ffda" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {t('success')}
            </Box>
          )}
          {status === 'error' && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                p: 2,
                borderRadius: '8px',
                border: '1px solid',
                borderColor: '#ff6b6b',
                bgcolor: 'rgba(255,107,107,0.06)',
                color: '#ff6b6b',
                fontSize: '14px',
                fontWeight: 500,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <circle cx="9" cy="9" r="8" stroke="#ff6b6b" strokeWidth="1.5" />
                <path d="M6 6l6 6M12 6l-6 6" stroke="#ff6b6b" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              {t('error')}{' '}
              <Box
                component="a"
                href="mailto:info@miguelgisbert.dev"
                onClick={() => trackEmailClick('form_error')}
                sx={{ color: '#ff6b6b', textDecoration: 'underline', fontWeight: 600 }}
              >
                info@miguelgisbert.dev
              </Box>
            </Box>
          )}
        </Box>
      </div>
    </section>
  )
}

export default ContactForm
