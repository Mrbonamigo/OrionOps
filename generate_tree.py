#!/usr/bin/env python3
"""
Generate a clean project tree structure excluding build artifacts and dependencies.
"""

import os
from pathlib import Path

# Directories and files to exclude
EXCLUDE_DIRS = {
    'node_modules',
    '.next',
    'dist',
    '.turbo',
    '.git',
    '__pycache__',
    '.pytest_cache',
    'build',
    'out',
    'coverage',
    '.idea',
    '.vscode',
}

EXCLUDE_FILES = {
    '.DS_Store',
    'Thumbs.db',
    '*.log',
    'pnpm-lock.yaml',
    'package-lock.json',
    'yarn.lock',
}

def should_exclude(path: Path) -> bool:
    """Check if a path should be excluded."""
    # Check directory exclusions
    for part in path.parts:
        if part in EXCLUDE_DIRS:
            return True

    # Check file exclusions
    if path.is_file():
        if path.name in EXCLUDE_FILES:
            return True
        # Exclude compiled JS files if TS exists
        if path.suffix == '.js':
            ts_equivalent = path.with_suffix('.ts')
            tsx_equivalent = path.with_suffix('.tsx')
            if ts_equivalent.exists() or tsx_equivalent.exists():
                return True
        # Exclude .map files
        if path.name.endswith('.map'):
            return True

    return False

def generate_tree(directory: Path, prefix: str = '', output_lines: list = None) -> list:
    """Generate tree structure recursively."""
    if output_lines is None:
        output_lines = []

    try:
        items = sorted(directory.iterdir(), key=lambda x: (not x.is_dir(), x.name.lower()))
    except PermissionError:
        return output_lines

    # Filter out excluded items
    items = [item for item in items if not should_exclude(item)]

    for i, item in enumerate(items):
        is_last = i == len(items) - 1
        current_prefix = '└── ' if is_last else '├── '
        next_prefix = '    ' if is_last else '│   '

        if item.is_dir():
            output_lines.append(f'{prefix}{current_prefix}{item.name}/')
            generate_tree(item, prefix + next_prefix, output_lines)
        else:
            output_lines.append(f'{prefix}{current_prefix}{item.name}')

    return output_lines

def main():
    """Main function to generate and save the tree."""
    root_dir = Path(__file__).parent

    print(f"Generating tree for: {root_dir}")
    print(f"Excluding: {', '.join(sorted(EXCLUDE_DIRS))}")
    print()

    output_lines = [
        f"# OrionOps Project Tree",
        f"",
        f"Generated on: {__import__('datetime').datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
        f"",
        f"```",
        f"OrionOps/",
    ]

    tree_lines = generate_tree(root_dir)
    for line in tree_lines:
        output_lines.append(line)

    output_lines.append("```")

    # Save to file
    output_file = root_dir / 'PROJECT_TREE.md'
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write('\n'.join(output_lines))

    print(f"✓ Tree saved to: {output_file}")
    print(f"✓ Total items: {len(tree_lines)}")

    # Also print to console (first 100 lines)
    print("\nFirst 100 lines:")
    print("=" * 60)
    for line in output_lines[:100]:
        print(line)
    if len(output_lines) > 100:
        print(f"\n... and {len(output_lines) - 100} more lines")

if __name__ == '__main__':
    main()

