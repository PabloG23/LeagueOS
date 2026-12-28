import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LeagueOSLandingLabPage } from '../LeagueOSLandingLabPage';
import { LeagueOSPresentationPage } from '../LeagueOSPresentationPage';

beforeAll(() => {
    if (!('IntersectionObserver' in window)) {
        class MockIntersectionObserver {
            observe() {}
            unobserve() {}
            disconnect() {}
            takeRecords() {
                return [];
            }
        }
        Object.defineProperty(window, 'IntersectionObserver', {
            writable: true,
            configurable: true,
            value: MockIntersectionObserver,
        });
    }
});

describe('LeagueOSLandingLabPage (/landing-lab)', () => {
    it('renders 3D minimalist hero, interactive demos, and triggers WhatsApp booking', async () => {
        const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

        render(
            <MemoryRouter initialEntries={['/landing-lab']}>
                <LeagueOSLandingLabPage />
            </MemoryRouter>
        );

        expect(screen.getByText(/El sistema operativo para ligas deportivas modernas/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Simular lectura INE/i })).toBeInTheDocument();

        // Toggle interactive match score from 3–2 back to 2–2 and back to 3–2
        const toggleScoreBtn = screen.getByRole('button', { name: /Volver a 2–2/i });
        fireEvent.click(toggleScoreBtn);
        expect(await screen.findByText('2–2')).toBeInTheDocument();

        const scoreGoalBtn = screen.getByRole('button', { name: /Registrar gol 89'/i });
        fireEvent.click(scoreGoalBtn);
        expect(await screen.findByText('3–2')).toBeInTheDocument();

        // Switch competition demo to Liguilla 3D tab
        const bracketTab = screen.getByRole('tab', { name: /Liguilla 3D/i });
        fireEvent.click(bracketTab);
        expect(screen.getByText(/Semifinal A · Global/i)).toBeInTheDocument();

        // Submit demo form
        fireEvent.change(screen.getByLabelText(/Tu nombre/i), { target: { value: 'Pedro González' } });
        fireEvent.change(screen.getByLabelText(/Nombre de tu liga/i), { target: { value: 'Liga Premier' } });
        fireEvent.change(screen.getByLabelText(/WhatsApp o correo/i), { target: { value: '7221234567' } });
        fireEvent.click(screen.getByRole('button', { name: /Agendar mi demo por WhatsApp/i }));

        expect(openSpy).toHaveBeenCalledTimes(1);
        expect(openSpy.mock.calls[0]?.[0]).toContain('https://wa.me/527221372365');
        openSpy.mockRestore();
    });
});

describe('LeagueOSPresentationPage (/presentacion)', () => {
    it('supports keyboard navigation (ArrowRight, ArrowLeft, numeric keys, and G overview)', async () => {
        render(
            <MemoryRouter initialEntries={['/presentacion']}>
                <LeagueOSPresentationPage />
            </MemoryRouter>
        );

        expect(screen.getByText('01/06')).toBeInTheDocument();

        // Navigate forward with ArrowRight
        fireEvent.keyDown(window, { key: 'ArrowRight' });
        expect(await screen.findByText('02/06')).toBeInTheDocument();
        expect(await screen.findByText(/Operación tradicional/i)).toBeInTheDocument();

        // Jump directly to slide 5 using key '5'
        fireEvent.keyDown(window, { key: '5' });
        expect(await screen.findByText('05/06')).toBeInTheDocument();
        expect(await screen.findByText(/Portales reales en producción/i)).toBeInTheDocument();

        // Navigate backward with ArrowLeft
        fireEvent.keyDown(window, { key: 'ArrowLeft' });
        expect(await screen.findByText('04/06')).toBeInTheDocument();

        // Open slide overview modal with 'g' and close with Escape
        fireEvent.keyDown(window, { key: 'g' });
        expect(await screen.findByText(/Saltar a cualquier escena/i)).toBeInTheDocument();
        fireEvent.keyDown(window, { key: 'Escape' });
    });
});
