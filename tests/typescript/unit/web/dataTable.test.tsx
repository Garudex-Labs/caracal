// Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
// Caracal, a product of Garudex Labs
//
// Covers console table layout and row actions.
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DataTable } from '@/components/ui/DataTable'

afterEach(cleanup)

function table(count: number, onRowClick?: (row: string) => void) {
  return render(
    <DataTable
      columns={[
        { id: 'name', header: 'Name', sortable: true, truncate: true, cell: (name) => name },
        { id: 'slug', header: 'Slug', truncate: true, cell: (name) => name.toLowerCase() },
        {
          id: 'actions',
          header: 'Actions',
          cell: () => (
            <button>
              <span>Edit</span>
            </button>
          ),
        },
      ]}
      rows={Array.from({ length: count }, (_, i) => 'Zone ' + i)}
      rowKey={(name) => name}
      onSortChange={vi.fn()}
      onRowClick={onRowClick}
      rowLabel={(name) => name}
    />,
  )
}

describe('DataTable layout', () => {
  it('reserves identity and secondary widths while allowing the table to scroll sideways', () => {
    table(1)
    const [name, slug] = screen.getAllByRole('columnheader')
    expect(name.className).toContain('first:min-w-64')
    expect(slug.className).toContain('min-w-32')
    expect(name.className).not.toContain('max-w-0')
    expect(screen.getByRole('table').parentElement?.className).toContain('overflow-auto')
  })

  it('uses the same casing for sort buttons and plain headers', () => {
    table(1)
    expect(screen.getByRole('button', { name: 'Sort by Name' }).className).toContain('uppercase')
    expect(screen.getByRole('columnheader', { name: 'Slug' }).className).toContain('uppercase')
  })

  it('only limits the height of larger pages', () => {
    table(8)
    expect(screen.getByRole('table').parentElement?.style.maxHeight).toBe('')
    cleanup()
    table(50)
    expect(screen.getByRole('table').parentElement?.style.maxHeight).not.toBe('')
  })
})

describe('DataTable actions', () => {
  it('keeps native rows and exposes one named native button per interactive row', () => {
    const open = vi.fn()
    table(1, open)
    const row = screen.getAllByRole('row')[1]
    const action = within(row).getByRole('button', { name: 'View details for Zone 0' })
    expect(action.tagName).toBe('BUTTON')
    expect(action.tabIndex).toBe(0)
    fireEvent.click(action)
    expect(open).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('zone 0'))
    expect(open).toHaveBeenCalledTimes(2)
    expect(open).toHaveBeenCalledWith('Zone 0')
  })

  it('leaves nested controls in charge of their own keyboard and pointer events', () => {
    const open = vi.fn()
    table(1, open)
    const edit = screen.getByRole('button', { name: 'Edit' })
    for (const key of ['Enter', ' ']) expect(fireEvent.keyDown(edit, { key })).toBe(true)
    fireEvent.click(screen.getByText('Edit'))
    expect(open).not.toHaveBeenCalled()
  })

  it('does not add detail actions to read-only rows', () => {
    table(1)
    expect(screen.queryByRole('button', { name: /View details/ })).toBeNull()
  })
})
