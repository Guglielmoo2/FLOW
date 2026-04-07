import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, MapPin } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import type { Event } from '@shared/domain/types';

interface EventCardProps {
  event: Event;
  venueName?: string;
}

export const EventCard: React.FC<EventCardProps> = ({ event, venueName }) => {
  const navigate = useNavigate();

  const formattedDate = event.date
    ? format(parseISO(event.date), 'd MMM yyyy', { locale: it })
    : null;

  return (
    <button
      onClick={() => navigate(`/event/${event.id}`)}
      className="w-full text-left group active:scale-[0.98] transition-transform duration-150"
    >
      <div className="rounded-2xl overflow-hidden bg-surface-container border border-white/5 shadow-lg">
        {/* Image */}
        <div className="relative h-44 w-full overflow-hidden bg-surface-container-high">
          {event.imageUrl ? (
            <img
              src={event.imageUrl}
              alt={event.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="font-headline text-3xl text-on-surface-variant/30 font-bold">
                {event.title[0]}
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-surface-container via-transparent to-transparent" />

          {/* Category chip */}
          {event.category && (
            <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-primary/20 backdrop-blur-sm border border-primary/30 text-primary text-[10px] font-bold uppercase tracking-widest">
              {event.category}
            </span>
          )}
        </div>

        {/* Content */}
        <div className="p-4 space-y-2">
          <h3 className="font-headline font-bold text-base text-on-surface leading-snug">
            {event.title}
          </h3>

          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {venueName && (
              <span className="flex items-center gap-1 text-xs text-on-surface-variant">
                <MapPin size={12} className="text-primary/70" />
                {venueName}
              </span>
            )}
            {formattedDate && (
              <span className="flex items-center gap-1 text-xs text-on-surface-variant">
                <Calendar size={12} className="text-primary/70" />
                {formattedDate}
              </span>
            )}
            {event.startTime && (
              <span className="flex items-center gap-1 text-xs text-on-surface-variant">
                <Clock size={12} className="text-primary/70" />
                {String(event.startTime).slice(0, 5)}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
};
