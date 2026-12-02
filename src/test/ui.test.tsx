import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from '../App';
import { LEADERBOARD_STORAGE_KEY } from '../engine/leaderboard';

describe('CloudPulse Arena Kiosk UI', () => {
  beforeEach(() => {
    window.localStorage.removeItem(LEADERBOARD_STORAGE_KEY);
  });

  it('renders TopBar, LiveHud, Canvas, and Attract Mode start overlay', () => {
    render(<App />);
    expect(screen.getByText('CloudPulse Arena')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /START BOOTH RUN/i })).toBeInTheDocument();
    expect(screen.getByLabelText('CloudPulse Arena Playfield')).toBeInTheDocument();
    expect(screen.getByLabelText('Booth Seed')).toHaveValue('C9-EXPO-2026');
  });

  it('switches modes cleanly across Blitz, Aim Trials, and 2P Booth Duel', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /30s Aim Trials/i }));
    expect(screen.getByText('Accuracy')).toBeInTheDocument();
    expect(screen.getByText('Reaction')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /2P Booth Duel/i }));
    expect(screen.getByText('P1 vs P2 Score')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /45s Booth Blitz/i }));
    expect(screen.getByText('Score')).toBeInTheDocument();
  });

  it('updates and randomizes the Booth Seed', () => {
    render(<App />);
    const seedInput = screen.getByLabelText('Booth Seed') as HTMLInputElement;
    fireEvent.change(seedInput, { target: { value: 'C9-FINALS' } });
    expect(seedInput.value).toBe('C9-FINALS');

    fireEvent.click(screen.getByRole('button', { name: /Randomize Seed/i }));
    expect(seedInput.value).toMatch(/^C9-BOOTH-\d{4}$/);
  });

  it('starts a booth run and enables live HUD controls', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /START BOOTH RUN/i }));
    expect(screen.queryByRole('button', { name: /START BOOTH RUN/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Phase Dash/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Restart/i })).toBeEnabled();
  });

  it('scores a target via accessible Auto-Hit in 30s Aim Trials', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /30s Aim Trials/i }));
    fireEvent.click(screen.getByRole('button', { name: /START BOOTH RUN/i }));

    const autoHitBtn = screen.getByRole('button', { name: /Auto-Hit/i });
    expect(autoHitBtn).toBeEnabled();
    fireEvent.click(autoHitBtn);

    expect(screen.getByText('1x')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('toggles audio mute state', () => {
    render(<App />);
    const audioBtn = screen.getByRole('button', { name: /Mute Audio/i });
    fireEvent.click(audioBtn);
    expect(screen.getByRole('button', { name: /Unmute Audio/i })).toBeInTheDocument();
    expect(screen.getByText('Muted')).toBeInTheDocument();
  });

  it('opens Leaderboard & Verifier, filters modes, and exports staff CSV', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Leaderboard & Verifier/i }));

    expect(screen.getByText('Expo Leaderboard')).toBeInTheDocument();
    expect(screen.getByText('Staff Receipt Verifier')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Aim 30s/i }));
    expect(screen.getByText('BLU')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Export Staff CSV/i }));
    expect(screen.getByText(/Exported \d+ rows to CSV/i)).toBeInTheDocument();
  });

  it('verifies authentic receipt and rejects tampered receipt in Staff Receipt Verifier', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Leaderboard & Verifier/i }));

    fireEvent.click(screen.getByRole('button', { name: /Verify Receipt/i }));
    expect(screen.getByText('VERIFIED')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Simulate Tamper/i }));
    expect(screen.getByText('INVALID RECEIPT')).toBeInTheDocument();
  });
});
