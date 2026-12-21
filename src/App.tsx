import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { Toaster } from 'sonner'
import { Loader2 } from 'lucide-react'
import { AuthProvider } from '@/contexts/AuthContext'
import { useAuth } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/routes/ProtectedRoute'
import { StudentLayout } from '@/components/layout/StudentLayout'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { getRoleHomePath } from '@/utils/homeRoute'
import { parseNativeNoteUrl } from '@/utils/noteLinks'

// Public
const LandingPage = lazy(() => import('@/pages/public/LandingPage').then((m) => ({ default: m.LandingPage })))
const LoginPage = lazy(() => import('@/pages/public/LoginPage').then((m) => ({ default: m.LoginPage })))
const RegisterPage = lazy(() => import('@/pages/public/RegisterPage').then((m) => ({ default: m.RegisterPage })))
const ForgotPasswordPage = lazy(() => import('@/pages/public/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })))

// Student
const StudentDashboard = lazy(() => import('@/pages/student/StudentDashboard').then((m) => ({ default: m.StudentDashboard })))
const SubjectsPage = lazy(() => import('@/pages/student/SubjectsPage').then((m) => ({ default: m.SubjectsPage })))
const SubjectDetailPage = lazy(() => import('@/pages/student/SubjectDetailPage').then((m) => ({ default: m.SubjectDetailPage })))
const ChapterNotesPage = lazy(() => import('@/pages/student/ChapterNotesPage').then((m) => ({ default: m.ChapterNotesPage })))
const NoteViewerPage = lazy(() => import('@/pages/student/NoteViewerPage').then((m) => ({ default: m.NoteViewerPage })))
const SearchPage = lazy(() => import('@/pages/student/SearchPage').then((m) => ({ default: m.SearchPage })))
const BookmarksPage = lazy(() => import('@/pages/student/BookmarksPage').then((m) => ({ default: m.BookmarksPage })))
const RequestsPage = lazy(() => import('@/pages/student/RequestsPage').then((m) => ({ default: m.RequestsPage })))
const NotificationsPage = lazy(() => import('@/pages/student/NotificationsPage').then((m) => ({ default: m.NotificationsPage })))
const ProfilePage = lazy(() => import('@/pages/student/ProfilePage').then((m) => ({ default: m.ProfilePage })))
const MyDoubtsPage = lazy(() => import('@/pages/student/MyDoubtsPage').then((m) => ({ default: m.MyDoubtsPage })))
const DoubtConversationPage = lazy(() => import('@/pages/student/DoubtConversationPage').then((m) => ({ default: m.DoubtConversationPage })))

// Admin (code-split so students never download admin/chart bundles)
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })))
const AdminSubjectsPage = lazy(() => import('@/pages/admin/AdminSubjectsPage').then((m) => ({ default: m.AdminSubjectsPage })))
const AdminAllSubjectsPage = lazy(() => import('@/pages/admin/AdminAllSubjectsPage').then((m) => ({ default: m.AdminAllSubjectsPage })))
const AdminChaptersPage = lazy(() => import('@/pages/admin/AdminChaptersPage').then((m) => ({ default: m.AdminChaptersPage })))
const AdminNotesPage = lazy(() => import('@/pages/admin/AdminNotesPage').then((m) => ({ default: m.AdminNotesPage })))
const AdminUploadPage = lazy(() => import('@/pages/admin/AdminUploadPage').then((m) => ({ default: m.AdminUploadPage })))
const AdminRequestsPage = lazy(() => import('@/pages/admin/AdminRequestsPage').then((m) => ({ default: m.AdminRequestsPage })))
const AdminStudentsPage = lazy(() => import('@/pages/admin/AdminStudentsPage').then((m) => ({ default: m.AdminStudentsPage })))
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })))
const AdminDoubtsPage = lazy(() => import('@/pages/admin/AdminDoubtsPage').then((m) => ({ default: m.AdminDoubtsPage })))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      refetchOnWindowFocus: false,
    },
  },
})

function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader2 className="h-7 w-7 animate-spin text-[#2563EB]" />
    </div>
  )
}

function AppHomeRoute() {
  const { user, isLoading } = useAuth()
  if (isLoading) return <PageLoader />
  return user?.is_active ? <Navigate to={getRoleHomePath(user.role)} replace /> : <LandingPage />
}

function SharedNoteRoute() {
  const { noteId } = useParams<{ noteId: string }>()
  const location = useLocation()
  const { user, isLoading } = useAuth()
  if (isLoading) return <PageLoader />
  if (!user?.is_active) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  const rolePath = user.role === 'admin' ? '/admin' : '/student'
  return <Navigate to={`${rolePath}/notes/${noteId}${location.search}`} replace />
}

function NativeNoteDeepLinks() {
  const navigate = useNavigate()

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let active = true
    let urlListener: { remove: () => Promise<void> } | null = null

    const openNoteUrl = (url: string) => {
      const path = parseNativeNoteUrl(url)
      if (path) navigate(path)
    }

    void CapApp.getLaunchUrl().then(
      (launch) => {
        if (active && launch?.url) openNoteUrl(launch.url)
      },
      (error: unknown) => console.error('Could not read the app launch URL.', error)
    )
    void CapApp.addListener('appUrlOpen', ({ url }) => openNoteUrl(url)).then(
      (listener) => {
        if (active) urlListener = listener
        else void listener.remove()
      },
      (error: unknown) => console.error('Could not register the note deep-link listener.', error)
    )

    return () => {
      active = false
      if (urlListener) void urlListener.remove()
    }
  }, [navigate])

  return null
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <NativeNoteDeepLinks />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<AppHomeRoute />} />
              <Route path="/shared/notes/:noteId" element={<SharedNoteRoute />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              {/* Student Routes */}
              <Route element={<ProtectedRoute allowedRole="student" />}>
                <Route path="/student" element={<StudentLayout />}>
                  <Route index element={<Navigate to="subjects" replace />} />
                  <Route path="dashboard" element={<StudentDashboard />} />
                  <Route path="subjects" element={<SubjectsPage />} />
                  <Route path="subjects/:subjectId" element={<SubjectDetailPage />} />
                  <Route path="chapters/:chapterId" element={<ChapterNotesPage />} />
                  <Route path="notes/:noteId" element={<NoteViewerPage />} />
                  <Route path="search" element={<SearchPage />} />
                  <Route path="bookmarks" element={<BookmarksPage />} />
                  <Route path="requests" element={<RequestsPage />} />
                  <Route path="doubts" element={<MyDoubtsPage />} />
                  <Route path="doubts/:doubtId" element={<DoubtConversationPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                </Route>
              </Route>

              {/* Admin Routes */}
              <Route element={<ProtectedRoute allowedRole="admin" />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Navigate to="all-subjects" replace />} />
                  <Route path="dashboard" element={<AdminDashboard />} />
                  <Route path="subjects" element={<AdminSubjectsPage />} />
                  <Route path="all-subjects" element={<AdminAllSubjectsPage />} />
                  <Route path="subjects/:subjectId" element={<SubjectDetailPage />} />
                  <Route path="chapters" element={<AdminChaptersPage />} />
                  <Route path="chapters/:chapterId" element={<ChapterNotesPage />} />
                  <Route path="notes" element={<AdminNotesPage />} />
                  <Route path="view-notes" element={<SubjectsPage />} />
                  <Route path="view-notes/subjects/:subjectId" element={<SubjectDetailPage />} />
                  <Route path="view-notes/chapters/:chapterId" element={<ChapterNotesPage />} />
                  <Route path="view-notes/notes/:noteId" element={<NoteViewerPage />} />
                  <Route path="notes/:noteId" element={<NoteViewerPage />} />
                  <Route path="upload" element={<AdminUploadPage />} />
                  <Route path="requests" element={<AdminRequestsPage />} />
                  <Route path="doubts" element={<AdminDoubtsPage />} />
                  <Route path="students" element={<AdminStudentsPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
      </AuthProvider>
    </QueryClientProvider>
  )
}
