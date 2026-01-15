'use client'

import { useState } from 'react'
import Sidebar from '@/components/Sidebar'
import ThemeToggle from '@/components/ThemeToggle'
import PersonaCard from '@/components/PersonaCard'
import { Menu } from 'lucide-react'
import { personas } from '@/lib/personas'

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const username = 'User' // Placeholder username

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 flex">
      {/* Sidebar */}
      <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />

      {/* Main content */}
      <div className="flex-1 flex flex-col lg:ml-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center justify-between px-4 lg:px-6 h-16">
            {/* Mobile menu button */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <Menu className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            </button>

            {/* Spacer for mobile */}
            <div className="flex-1 lg:hidden" />

            {/* Theme toggle */}
            <ThemeToggle />
          </div>
        </header>

        {/* Main content area */}
        <main className="flex-1 p-4 lg:p-6">
          <div className="max-w-7xl mx-auto">
            {/* Welcome message */}
            <div className="mb-8">
              <h1 className="text-2xl lg:text-3xl font-semibold text-gray-900 dark:text-white">
                Welcome back, <span className="text-gray-600 dark:text-gray-400">{username}</span>
              </h1>
            </div>

            {/* For you section */}
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                For you
              </h2>
              
              {/* Cards grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {personas.map((persona) => (
                  <PersonaCard key={persona.id} persona={persona} />
                ))}
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  )
}
