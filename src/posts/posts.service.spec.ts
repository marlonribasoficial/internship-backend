import { ForbiddenException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { CommentsService } from '../comments/comments.service';
import { ReactionsService } from '../reactions/reactions.service';
import { ReportsService } from '../reports/reports.service';
import { Post } from '../schemas/post/post.schema';
import { UsersService } from '../users/users.service';
import { PostsService } from './posts.service';

describe('PostsService', () => {
  let service: PostsService;
  const model = { findById: jest.fn(), findByIdAndDelete: jest.fn() };
  const comments = { deleteByPostId: jest.fn() };
  const reactions = { deleteByPostId: jest.fn() };
  const reports = { deleteByPostId: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    model.findById.mockResolvedValue({ user: { id: 'autor' } });

    const module = await Test.createTestingModule({
      providers: [
        PostsService,
        { provide: getModelToken(Post.name), useValue: model },
        { provide: UsersService, useValue: {} },
        { provide: CommentsService, useValue: comments },
        { provide: ReactionsService, useValue: reactions },
        { provide: ReportsService, useValue: reports },
      ],
    }).compile();

    service = module.get(PostsService);
  });

  it('deleta o post com comentários, reações e denúncias', async () => {
    await service.deletePost('post', 'autor');

    expect(model.findByIdAndDelete).toHaveBeenCalledWith('post');
    for (const child of [comments, reactions, reports]) {
      expect(child.deleteByPostId).toHaveBeenCalledWith('post');
    }
  });

  it('só o autor pode editar ou deletar', async () => {
    await expect(service.deletePost('post', 'outro')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.updatePost('post', {}, 'outro')).rejects.toThrow(
      ForbiddenException,
    );
    expect(model.findByIdAndDelete).not.toHaveBeenCalled();
  });
});
