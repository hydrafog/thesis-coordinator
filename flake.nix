{
  description = "Development environment for Thesis Coordinator";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = import nixpkgs { inherit system; };
        nodejs = pkgs.nodejs_22;
        pnpm = pkgs.pnpm_10;
      in {
        devShells.default = pkgs.mkShell {
          packages = with pkgs; [
            nodejs
            pnpm
            python3
            python3Packages.pip
            git
            gh
            postgresql_16
            docker
            docker-compose
            typst
            cloudflared
            stdenv.cc.cc.lib
          ];

          LD_LIBRARY_PATH = pkgs.lib.makeLibraryPath [ pkgs.stdenv.cc.cc.lib ];

          shellHook = ''
            echo "Thesis Coordinator development shell"

            # Fail on missing required tools (conventions.md [STRUCTURE]).
            missing=0
            for tool in node pnpm python3 git nix; do
              if ! command -v "$tool" >/dev/null 2>&1; then
                echo "missing required tool: $tool" >&2
                missing=1
              fi
            done
            if [ "$missing" -ne 0 ]; then
              echo "install missing tools before continuing" >&2
              exit 1
            fi

            # Print pinned tool versions.
            echo "Node: $(node --version)"
            echo "pnpm: $(pnpm --version)"
            echo "Python: $(python3 --version 2>&1)"
            echo "Git: $(git --version)"
            if command -v typst >/dev/null 2>&1; then
              echo "Typst: $(typst --version)"
            fi
          '';
        };
      });
}
