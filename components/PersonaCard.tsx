import Link from 'next/link'
import { Persona } from '@/lib/personas'

interface PersonaCardProps {
  persona: Persona
}

export default function PersonaCard({ persona }: PersonaCardProps) {
  return (
    <Link
      href={`/chat/${persona.id}`}
      className="group relative bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 hover:border-gray-300 dark:hover:border-gray-600 transition-all hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]"
    >
      <div className="flex flex-col items-center text-center">
        {/* Avatar with image or fallback */}
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 mb-4 flex items-center justify-center text-white text-xl font-semibold shadow-md group-hover:shadow-lg transition-shadow overflow-hidden relative">
          {persona.avatarImage ? (
            <img
              src={persona.avatarImage}
              alt={persona.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                // Replace with letter fallback on error
                const parent = e.currentTarget.parentElement
                if (parent) {
                  parent.innerHTML = `<span class="text-white text-xl font-semibold">${persona.avatarLetter}</span>`
                }
              }}
            />
          ) : (
            <span>{persona.avatarLetter}</span>
          )}
        </div>
        
        {/* Bot name */}
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
          {persona.name}
        </h3>
      </div>
    </Link>
  )
}
